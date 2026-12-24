import { isTimeZone } from "@/lib/dates";
import { findGoal } from "@/lib/goals";

export type OnboardingInput = {
  goal: string;
  why: string;
  currentWeight: string;
  goalWeight: string;
  weightUnit: string;
  notes: string;
  morning: string;
  evening: string;
  timezone: string;
};

export const LIMITS = { why: 500, notes: 1000 };
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** An optional weight: undefined when left blank, null when it isn't believable. */
export function parseWeight(text: string, unit: "lb" | "kg") {
  if (!text.trim()) return undefined;
  const value = Number(text.trim().replace(",", "."));
  const [min, max] = unit === "kg" ? [10, 700] : [20, 1500];
  return Number.isFinite(value) && value >= min && value <= max ? Math.round(value * 10) / 10 : null;
}

/** Checks the answers from the browser, which can't be trusted, before anything is saved. */
export function parseOnboarding(input: OnboardingInput) {
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const goal = findGoal(input?.goal);
  if (!goal) return { error: "Pick a goal to start with." } as const;

  const why = text(input.why).slice(0, LIMITS.why);
  if (!why) return { error: "Tell your future self why this matters." } as const;

  const unit = input.weightUnit === "kg" ? "kg" : "lb";
  const currentWeight = parseWeight(text(input.currentWeight), unit);
  const goalWeight = parseWeight(text(input.goalWeight), unit);
  if (currentWeight === null || goalWeight === null) {
    return { error: `Check the weight numbers (in ${unit}), or leave them blank.` } as const;
  }

  const morning = text(input.morning);
  const evening = text(input.evening);
  if (!TIME.test(morning) || !TIME.test(evening)) return { error: "Choose both check-in times." } as const;

  const timezone = text(input.timezone);
  if (!timezone || !isTimeZone(timezone)) return { error: "Choose your time zone." } as const;

  return {
    goal,
    why,
    unit,
    currentWeight,
    goalWeight,
    notes: text(input.notes).slice(0, LIMITS.notes),
    morning,
    evening,
    timezone,
  } as const;
}
