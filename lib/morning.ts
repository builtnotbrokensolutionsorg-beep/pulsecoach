import "server-only";
import { localDate, localHour } from "@/lib/dates";
import type { Profile } from "@/lib/profile";
import type { createClient } from "@/lib/supabase/server";
import { morningMessage } from "@/lib/words";

/**
 * The first time the app is opened on a new day (from 4am), puts a good-morning message in the chat.
 * It never blocks the screen: if anything fails, the screen simply loads without it.
 */
export async function ensureMorningMessage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  profile: Profile,
  name: string | null,
) {
  const zone = profile.timezone;
  const hour = localHour(zone);
  if (hour < 4) return;

  const rolled = await supabase.rpc("carry_forward_missions");
  if (rolled.error) return console.error("carry_forward_missions failed:", rolled.error.message);

  const today = localDate(zone);
  const yesterday = localDate(zone, new Date(Date.now() - 86_400_000));
  const [missions, progress] = await Promise.all([
    supabase.from("daily_missions").select("title, completed, target_date").gte("target_date", yesterday).order("created_at").order("title"),
    supabase.rpc("refresh_progress").single<{ streak: number; points: number }>(),
  ]);
  if (missions.error || progress.error) return;

  const content = morningMessage({
    name,
    hour,
    todo: missions.data.filter((m) => m.target_date === today && !m.completed).map((m) => m.title),
    doneYesterday: missions.data.filter((m) => m.target_date === yesterday && m.completed).length,
    streak: progress.data.streak,
  });
  const added = await supabase.rpc("add_morning_message", { p_content: content });
  if (added.error) console.error("add_morning_message failed:", added.error.message);
}
