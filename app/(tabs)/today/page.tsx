import { MorningNudge } from "@/components/morning-nudge";
import { BlurScope } from "@/components/today/blur-scope";
import { MissionList } from "@/components/today/mission-list";
import { QuickSync } from "@/components/today/quick-sync";
import { getSessionUser } from "@/lib/auth";
import { formatDay, formatTime, localDate, localHour } from "@/lib/dates";
import { findGoal } from "@/lib/goals";
import type { Mission } from "@/lib/missions";
import { ensureMorningMessage } from "@/lib/morning";
import { requireOnboarded } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { greeting, isChristmas } from "@/lib/words";

export const metadata = { title: "Today" };

export default async function TodayPage() {
  const profile = await requireOnboarded();
  const today = localDate(profile.timezone);
  const supabase = await createClient();
  const name = (await getSessionUser())?.displayName ?? null;
  await ensureMorningMessage(supabase, profile, name);

  // Both are safe to repeat: they only fill in what a new day is missing.
  const rolled = await supabase.rpc("carry_forward_missions");
  if (rolled.error) throw new Error(`Could not set up today: ${rolled.error.message}`);
  const progress = await supabase.rpc("refresh_progress").single<{ streak: number; points: number }>();

  const [missions, logs, lastWeight, reminders] = await Promise.all([
    supabase
      .from("daily_missions")
      .select("id, title, category, completed, source_label")
      .eq("target_date", today)
      .order("created_at")
      .order("title"),
    supabase
      .from("health_logs")
      .select("log_type, summary_text, logged_at")
      .eq("notes", "Daily sync")
      .gte("logged_at", new Date(new Date().getTime() - 48 * 3600 * 1000).toISOString())
      .order("logged_at", { ascending: false }),
    supabase.from("health_logs").select("unit").eq("log_type", "weight").order("logged_at", { ascending: false }).limit(1),
    supabase.from("reminders").select("id, label, time_local, schedule_type").eq("is_active", true).order("time_local").limit(5),
  ]);
  const failure = progress.error ?? missions.error ?? logs.error ?? lastWeight.error ?? reminders.error;
  if (failure) throw new Error(`Could not load today: ${failure.message}`);

  const logged: Record<string, string> = {};
  for (const log of logs.data ?? []) {
    if (localDate(profile.timezone, new Date(log.logged_at)) === today) logged[log.log_type] ??= log.summary_text;
  }

  const goal = findGoal(profile.primary_goal_track);
  const streak = progress.data?.streak ?? 0;
  const morning = profile.check_in_morning_time ? formatTime(profile.check_in_morning_time) : null;

  return (
    <BlurScope
      initial={profile.blur_details_default}
      heading={
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {greeting(localHour(profile.timezone))}
            {name ? `, ${name}` : ""}
          </h1>
          <p className="text-muted">{formatDay(today)}</p>
        </div>
      }
    >
      <MissionList
        missions={(missions.data ?? []) as Mission[]}
        name={name}
        hour={localHour(profile.timezone)}
        christmas={isChristmas(today)}
      />

      <section className="rounded-3xl bg-ink p-5 text-white">
        <p className="font-semibold">
          Why you&apos;re doing this
          {goal && <span className="private inline-block">&nbsp;· {goal.label}</span>}
        </p>
        <p className="private mt-2 text-xl leading-snug">{profile.future_you_why}</p>
        {streak > 0 && (
          <p className="mt-4 rounded-2xl bg-white/10 p-3 text-center text-lg">
            ⭐ <strong>{streak}</strong> {streak === 1 ? "day" : "days in a row"} · <strong>{progress.data?.points ?? 0}</strong> points
          </p>
        )}
      </section>

      <MorningNudge time={morning} whenOffOnly />

      <details className="rounded-3xl border border-line bg-surface p-4">
        <summary className="min-h-10 cursor-pointer text-lg font-bold">My numbers (weight, sleep, steps)</summary>
        <div className="pt-3">
          <QuickSync logged={logged} weightUnit={lastWeight.data?.[0]?.unit === "kg" ? "kg" : "lb"} />
        </div>
      </details>

      {Boolean(reminders.data?.length) && (
        <section className="space-y-2 rounded-3xl border border-line bg-surface p-4">
          <h2 className="font-bold">Reminders</h2>
          <ul className="divide-y divide-line">
            {reminders.data!.map((r) => (
              <li key={r.id} className="flex justify-between gap-3 py-2">
                <span className="private">{r.label}</span>
                <span className="shrink-0 text-muted">{formatTime(r.time_local)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </BlurScope>
  );
}
