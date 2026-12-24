"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { localDate } from "@/lib/dates";
import { isCategory } from "@/lib/missions";
import { getProfile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { parseSync, type SyncInput } from "@/lib/sync";

type Result = { error?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FAILED = "That didn't save. Please try again.";

/** Streak and points follow from the data, so recompute after every change. */
async function refresh(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { error } = await supabase.rpc("refresh_progress");
  if (error) console.error("refresh_progress failed:", error.message);
  revalidatePath("/today");
}

export async function setMissionCompleted(id: string, completed: boolean): Promise<Result> {
  await requireUser();
  if (!UUID.test(String(id)) || typeof completed !== "boolean") return { error: FAILED };

  const supabase = await createClient();
  const { error } = await supabase.from("daily_missions").update({ completed }).eq("id", id);
  if (error) return { error: FAILED };
  await refresh(supabase);
  return {};
}

export async function addMission(title: string, category: string): Promise<Result> {
  await requireUser();
  const clean = typeof title === "string" ? title.trim().slice(0, 120) : "";
  if (!clean) return { error: "Give your mission a name." };
  if (!isCategory(category)) return { error: "Pick a type." };

  const { timezone } = await getProfile();
  const supabase = await createClient();
  const { error } = await supabase
    .from("daily_missions")
    .insert({ title: clean, category, target_date: localDate(timezone), source_label: "Added by you" });
  if (error) return { error: FAILED };
  await refresh(supabase);
  return {};
}

export async function saveDailySync(input: SyncInput): Promise<Result> {
  await requireUser();
  const parsed = parseSync(input);
  if ("error" in parsed) return { error: parsed.error };

  const { timezone } = await getProfile();
  const today = localDate(timezone);
  const supabase = await createClient();

  // Saving again on the same day corrects today's entry instead of adding (and scoring) another.
  const { data: recent, error: readError } = await supabase
    .from("health_logs")
    .select("id, log_type, logged_at")
    .eq("notes", "Daily sync")
    .gte("logged_at", new Date(Date.now() - 48 * 3600 * 1000).toISOString())
    .order("logged_at", { ascending: false });
  if (readError) return { error: FAILED };

  for (const entry of parsed.entries) {
    const existing = recent.find((r) => r.log_type === entry.log_type && localDate(timezone, new Date(r.logged_at)) === today);
    const { error } = existing
      ? await supabase.from("health_logs").update(entry).eq("id", existing.id)
      : await supabase.from("health_logs").insert({ ...entry, notes: "Daily sync" });
    if (error) {
      await refresh(supabase);
      return { error: FAILED };
    }
  }
  await refresh(supabase);
  return {};
}

export async function setBlurDetails(blur: boolean): Promise<Result> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("users").update({ blur_details_default: blur === true }).eq("id", user.id);
  if (error) return { error: FAILED };
  revalidatePath("/today");
  return {};
}
