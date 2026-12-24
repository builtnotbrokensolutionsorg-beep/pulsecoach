import { getSessionUser } from "@/lib/auth";
import { executeActions } from "@/lib/coach/execute";
import { generate, llmConfigured, llmErrorMessage } from "@/lib/coach/llm";
import { MESSAGE_COLUMNS, toChatMessages } from "@/lib/coach/messages";
import { systemPrompt } from "@/lib/coach/prompt";
import { readReply } from "@/lib/coach/reply";
import { coachOutput } from "@/lib/coach/schema";
import { buildTurns } from "@/lib/coach/turns";
import { IMAGE_TYPES, LIMITS, isIntent, type ImageType, type Intent } from "@/lib/coach/types";
import { localDate } from "@/lib/dates";
import { getProfile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

const fail = (error: string, status: number) => Response.json({ error }, { status });

const MESSAGE_TYPE: Record<Intent, string> = {
  text: "text",
  meal_log: "meal_log",
  workout_log: "workout_log",
  sleep: "checkin",
  menu_pick: "menu_pick",
  checkin: "checkin",
};

/** The file's first bytes say what it really is, whatever the browser claimed. */
function imageType(bytes: Buffer): ImageType | null {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function POST(request: Request) {
  // Cookies sign the person in, so refuse requests that another website started.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && URL.parse(origin)?.host !== host) return fail("Not allowed.", 403);

  const user = await getSessionUser();
  if (!user) return fail("Please sign in again.", 401);
  const profile = await getProfile();
  if (!profile.primary_goal_track) return fail("Finish setting up first.", 409);
  if (!llmConfigured()) return fail("The coach isn't connected yet: add LLM_API_KEY on the server.", 503);

  const form = await request.formData().catch(() => null);
  if (!form) return fail("That message didn't arrive properly.", 400);
  const intent = form.get("intent") ?? "text";
  if (!isIntent(intent)) return fail("Unknown kind of message.", 400);
  const text = intent === "checkin" ? "" : String(form.get("text") ?? "").trim().slice(0, LIMITS.text);

  let image: { bytes: Buffer; type: ImageType } | undefined;
  const file = form.get("image");
  if (intent !== "checkin" && file instanceof File && file.size > 0) {
    if (file.size > LIMITS.imageBytes) return fail("That photo is too big. Try a smaller one.", 413);
    const bytes = Buffer.from(await file.arrayBuffer());
    const type = imageType(bytes);
    if (!type || !IMAGE_TYPES.includes(type)) return fail("Use a JPEG, PNG or WebP photo.", 415);
    image = { bytes, type };
  }
  if (intent !== "checkin" && !text && !image) return fail("Write something or add a photo.", 400);

  const supabase = await createClient();
  const today = localDate(profile.timezone);
  const rolled = await supabase.rpc("carry_forward_missions");
  if (rolled.error) return fail("I couldn't load your day. Please try again.", 500);

  const [plans, missions, logs, history] = await Promise.all([
    supabase.from("plans").select("title, ai_summary, start_date, duration_days").eq("is_active", true),
    supabase.from("daily_missions").select("id, title, category, completed").eq("target_date", today).order("created_at"),
    supabase
      .from("health_logs")
      .select("log_type, logged_at, summary_text, calories, severity_1_10")
      .gte("logged_at", new Date(Date.now() - 7 * 86_400_000).toISOString())
      .order("logged_at", { ascending: false })
      .limit(80),
    supabase.from("messages").select(MESSAGE_COLUMNS).order("created_at", { ascending: false }).limit(12),
  ]);
  if (plans.error || missions.error || logs.error || history.error) {
    return fail("I couldn't load your day. Please try again.", 500);
  }

  let answer;
  try {
    answer = await generate({
      system: systemPrompt({
        name: user.displayName,
        timezone: profile.timezone,
        goal: profile.primary_goal_track,
        why: profile.future_you_why,
        allergies: profile.allergies_prefs,
        plans: plans.data,
        missions: missions.data,
        logs: logs.data.reverse(),
        checkIns: [profile.check_in_morning_time, profile.check_in_evening_time],
      }),
      messages: buildTurns(history.data.reverse(), {
        intent,
        text,
        image: image && { type: image.type, base64: image.bytes.toString("base64") },
      }),
      schema: coachOutput,
    });
  } catch (error) {
    console.error("Coach call failed:", error instanceof Error ? error.message : error);
    return fail(llmErrorMessage(error), 502);
  }

  const reply = readReply(answer.text, answer.stopReason);
  const actions = intent === "checkin" ? [] : reply.actions;
  const receipts = await executeActions(supabase, actions, today, missions.data);
  if (receipts.length) await supabase.rpc("refresh_progress");

  // Photos are stored only once the coach has answered, so failed sends leave nothing behind.
  let imagePath: string | null = null;
  if (image) {
    const path = `${user.id}/${crypto.randomUUID()}.${image.type.split("/")[1]}`;
    const upload = await supabase.storage.from("uploads").upload(path, image.bytes, { contentType: image.type });
    if (upload.error) console.error("Photo upload failed:", upload.error.message);
    else imagePath = path;
  }

  const saved = [];
  if (intent !== "checkin") {
    saved.push(
      await supabase
        .from("messages")
        .insert({ role: "user", content: text, message_type: MESSAGE_TYPE[intent], image_url: imagePath })
        .select(MESSAGE_COLUMNS)
        .single(),
    );
  }
  saved.push(
    await supabase
      .from("messages")
      .insert({
        role: "assistant",
        content: reply.text,
        message_type: MESSAGE_TYPE[intent],
        metadata_json: { card: reply.card, receipts },
      })
      .select(MESSAGE_COLUMNS)
      .single(),
  );

  const rows = saved.flatMap((s) => (s.data ? [s.data] : []));
  if (rows.length !== saved.length) return fail("The reply couldn't be saved. Please try again.", 500);
  return Response.json({ messages: await toChatMessages(supabase, rows) });
}
