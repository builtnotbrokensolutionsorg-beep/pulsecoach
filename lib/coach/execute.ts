import "server-only";
import type { SafeAction } from "@/lib/coach/schema";
import type { Receipt } from "@/lib/coach/types";
import { formatTime } from "@/lib/dates";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;
type Mission = { id: string; title: string; completed: boolean };

/** Saves the coach's actions as the signed-in person. Returns a receipt for each one that worked. */
export async function executeActions(supabase: Client, actions: SafeAction[], today: string, missions: Mission[]) {
  const receipts: Receipt[] = [];
  const failed = (what: string, message: string) => console.error(`${what} failed:`, message);

  for (const action of actions) {
    if (action.type === "log_health") {
      const { error } = await supabase.from("health_logs").insert(action.payload);
      if (error) failed("log_health", error.message);
      else receipts.push({ type: action.type, label: `Logged ${LOG_NAMES[action.payload.log_type]}: ${action.payload.summary_text}` });
    } else if (action.type === "toggle_mission") {
      // Only today's missions, and only when it actually changes.
      const mission = missions.find((m) => m.id === action.payload.mission_id);
      if (!mission || mission.completed === action.payload.completed) continue;
      const { error } = await supabase.from("daily_missions").update({ completed: action.payload.completed }).eq("id", mission.id);
      if (error) failed("toggle_mission", error.message);
      else {
        mission.completed = action.payload.completed;
        receipts.push({ type: action.type, label: `${mission.completed ? "Done" : "Unticked"}: ${mission.title}` });
      }
    } else if (action.type === "create_reminder") {
      const { label, schedule_type, days_of_week, time_local } = action.payload;
      const { error } = await supabase
        .from("reminders")
        .insert({ label, schedule_type, days_of_week_json: days_of_week, time_local });
      if (error) failed("create_reminder", error.message);
      else receipts.push({ type: action.type, label: `Reminder saved: ${label}, ${formatTime(time_local)} ${schedule_type}` });
    } else {
      const { title, summary, duration_days, missions: planned } = action.payload;
      const { data: plan, error } = await supabase
        .from("plans")
        .insert({ title, ai_summary: summary, duration_days, source_type: "custom", start_date: today })
        .select("id")
        .single();
      if (error) {
        failed("create_plan", error.message);
        continue;
      }
      const added = await supabase
        .from("daily_missions")
        .insert(planned.map((m) => ({ ...m, plan_id: plan.id, target_date: today, source_label: title })));
      if (added.error) failed("create_plan missions", added.error.message);
      else receipts.push({ type: action.type, label: `New plan: ${title} (${planned.length} daily missions)` });
    }
  }
  return receipts;
}

const LOG_NAMES = {
  meal: "meal",
  workout: "workout",
  weight: "weight",
  sleep: "sleep",
  symptom: "symptom",
  bp: "blood pressure",
  medication: "medication",
  steps: "steps",
} as const;
