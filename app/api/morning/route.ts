import { createClient } from "@supabase/supabase-js";
import { createHash, timingSafeEqual } from "node:crypto";
import { sendNotification } from "web-push";
import { localDate } from "@/lib/dates";
import { supabaseEnv } from "@/lib/env";
import { isDue } from "@/lib/push/due";
import { parseSubscription } from "@/lib/push/subscription";

export const maxDuration = 60;

const hash = (value: string) => createHash("sha256").update(value).digest();

/** Sends the morning notification to everyone it's due for. A scheduler calls this every 15 minutes. */
export async function POST(request: Request) {
  const { CRON_SECRET, SUPABASE_SECRET_KEY, VAPID_PRIVATE_KEY, NEXT_PUBLIC_VAPID_PUBLIC_KEY } = process.env;
  const subject = process.env.VAPID_SUBJECT || process.env.URL;
  const env = supabaseEnv();
  if (!env || !CRON_SECRET || !SUPABASE_SECRET_KEY || !VAPID_PRIVATE_KEY || !NEXT_PUBLIC_VAPID_PUBLIC_KEY || !subject) {
    return Response.json({ error: "Morning notifications aren't set up." }, { status: 503 });
  }
  const given = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(hash(given), hash(`Bearer ${CRON_SECRET}`))) {
    return Response.json({ error: "Not allowed." }, { status: 401 });
  }

  const supabase = createClient(env.url, SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: people, error } = await supabase
    .from("users")
    .select("id, display_name, timezone, check_in_morning_time, morning_nudge_on, push_subscription")
    .not("push_subscription", "is", null)
    .not("check_in_morning_time", "is", null)
    .limit(500);
  if (error) {
    console.error("Morning list failed:", error.message);
    return Response.json({ error: "Could not load who is due." }, { status: 500 });
  }

  let sent = 0;
  for (const person of people) {
    if (!isDue(person)) continue;
    const today = localDate(person.timezone);
    // Claim today first, so two overlapping runs can't both send.
    const claim = await supabase
      .from("users")
      .update({ morning_nudge_on: today })
      .eq("id", person.id)
      .or(`morning_nudge_on.is.null,morning_nudge_on.neq.${today}`)
      .select("id");
    if (claim.error || !claim.data.length) continue;

    const subscription = parseSubscription(person.push_subscription);
    if (!subscription) continue;
    try {
      // The words stay general: they show on a locked screen.
      await sendNotification(
        subscription,
        JSON.stringify({
          title: `Good morning${person.display_name ? `, ${person.display_name}` : ""}! ☀️`,
          body: "Your day is ready. Tap to see today's little list.",
        }),
        { vapidDetails: { subject, publicKey: NEXT_PUBLIC_VAPID_PUBLIC_KEY, privateKey: VAPID_PRIVATE_KEY }, TTL: 3 * 3600, urgency: "high" },
      );
      sent += 1;
    } catch (failure) {
      const status = (failure as { statusCode?: number }).statusCode;
      // The phone has unsubscribed, so stop trying.
      if (status === 404 || status === 410) await supabase.from("users").update({ push_subscription: null }).eq("id", person.id);
      else console.error("Morning notification failed:", status ?? (failure as Error).message);
    }
  }
  return Response.json({ sent });
}
