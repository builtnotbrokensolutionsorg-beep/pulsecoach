"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { parseOnboarding, type OnboardingInput } from "@/lib/onboarding";
import { createClient } from "@/lib/supabase/server";

export async function completeOnboarding(input: OnboardingInput): Promise<{ error: string }> {
  const user = await requireUser();
  const answers = parseOnboarding(input);
  if ("error" in answers) return { error: answers.error! };

  const { goal, why, unit, currentWeight, goalWeight, notes, morning, evening, timezone } = answers;
  const name = user.displayName ? `, ${user.displayName}` : "";

  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_onboarding", {
    p_timezone: timezone,
    p_goal_track: goal.id,
    p_future_you_why: why,
    p_allergies_prefs: notes || null,
    p_morning: morning,
    p_evening: evening,
    p_plan_title: "Starter plan",
    p_plan_summary:
      `Three small daily habits to get started (${goal.label.toLowerCase()}).` +
      (goalWeight === undefined ? "" : ` Goal weight: ${goalWeight} ${unit}.`),
    p_missions: goal.missions,
    p_welcome:
      `Welcome${name}! I'm really glad you're here. I've put three small things on today's list. ` +
      `Tap Today to tick them off. Small steps count.`,
    p_weight: currentWeight ?? null,
    p_weight_unit: unit,
  });
  if (error) {
    console.error("complete_onboarding failed:", error.message);
    return { error: "That didn't save. Please try again." };
  }
  await supabase.rpc("refresh_progress");

  revalidatePath("/", "layout");
  redirect("/");
}
