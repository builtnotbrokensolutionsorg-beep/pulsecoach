"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { completeOnboarding } from "@/app/onboarding/actions";
import { GOALS } from "@/lib/goals";
import { LIMITS, parseWeight, type OnboardingInput } from "@/lib/onboarding";

const field =
  "w-full rounded-2xl border border-line bg-white px-4 py-3 text-base text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

const TITLES = ["What would you like to work on?", "Meet Future You", "Anything to keep in mind?", "When should we check in?"];

const noSubscribe = () => () => {};
const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

export function OnboardingWizard() {
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();
  const detectedZone = useSyncExternalStore(noSubscribe, deviceZone, () => "");
  const [form, setForm] = useState<OnboardingInput>({
    goal: "",
    why: "",
    currentWeight: "",
    goalWeight: "",
    weightUnit: "lb",
    notes: "",
    morning: "08:00",
    evening: "20:00",
    timezone: "",
  });
  const set = (key: keyof OnboardingInput) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const timezone = form.timezone || detectedZone;
  const zones = detectedZone ? [...new Set([detectedZone, ...Intl.supportedValuesOf("timeZone"), "UTC"])] : [];

  function problem() {
    if (step === 0 && !form.goal) return "Pick a goal to start with.";
    if (step === 1) {
      if (!form.why.trim()) return "Tell your future self why this matters.";
      const unit = form.weightUnit === "kg" ? "kg" : "lb";
      if (parseWeight(form.currentWeight, unit) === null || parseWeight(form.goalWeight, unit) === null) {
        return `Check the weight numbers (in ${unit}), or leave them blank.`;
      }
    }
    return "";
  }

  // Enter and the main button both land here: move on, or save on the last step.
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = problem();
    setError(found);
    if (found) return;
    if (step < TITLES.length - 1) return setStep(step + 1);
    startSaving(async () => {
      const result = await completeOnboarding({ ...form, timezone });
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div>
        <p className="text-xs font-medium text-muted">
          Step {step + 1} of {TITLES.length}
        </p>
        <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
          {TITLES.map((title, i) => (
            <span key={title} className={`h-1.5 rounded-full ${i <= step ? "bg-accent" : "bg-line"}`} />
          ))}
        </div>
      </div>

      <div className="space-y-4 rounded-3xl border border-line bg-surface p-4">
        <h1 className="text-2xl font-bold tracking-tight">{TITLES[step]}</h1>

        {step === 0 && (
          <fieldset className="space-y-2">
            <legend className="sr-only">Goal</legend>
            {GOALS.map((goal) => (
              <label
                key={goal.id}
                className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-line bg-white px-4 py-2 has-checked:border-accent has-checked:ring-2 has-checked:ring-accent/20"
              >
                <input type="radio" name="goal" value={goal.id} checked={form.goal === goal.id} onChange={set("goal")} className="h-5 w-5 accent-accent" />
                <span>
                  <span className="block font-semibold">{goal.label}</span>
                  <span className="block text-sm text-muted">{goal.blurb}</span>
                </span>
              </label>
            ))}
          </fieldset>
        )}

        {step === 1 && (
          <>
            <label className="block space-y-2">
              <span className="text-sm text-muted">Picture yourself a few months from now. What are you doing, and why does it matter to you?</span>
              <textarea value={form.why} onChange={set("why")} maxLength={LIMITS.why} rows={4} placeholder="I want to keep up with the grandkids at the park." className={field} />
            </label>
            <fieldset className="space-y-2">
              <legend className="text-sm text-muted">Weight, if you like (optional)</legend>
              <div className="grid grid-cols-[1fr_1fr_auto] gap-2 pt-2">
                <input value={form.currentWeight} onChange={set("currentWeight")} inputMode="decimal" aria-label="Current weight" placeholder="Now" className={field} />
                <input value={form.goalWeight} onChange={set("goalWeight")} inputMode="decimal" aria-label="Goal weight" placeholder="Goal" className={field} />
                <select value={form.weightUnit} onChange={set("weightUnit")} aria-label="Weight unit" className={`${field} w-auto px-3`}>
                  <option value="lb">lb</option>
                  <option value="kg">kg</option>
                </select>
              </div>
            </fieldset>
          </>
        )}

        {step === 2 && (
          <label className="block space-y-2">
            <span className="text-sm text-muted">Food allergies, likes and dislikes, or notes for your coach. You can leave this blank.</span>
            <textarea value={form.notes} onChange={set("notes")} maxLength={LIMITS.notes} rows={5} placeholder="No shellfish. Not a morning person." className={field} />
          </label>
        )}

        {step === 3 && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-sm text-muted">Morning</span>
                <input type="time" value={form.morning} onChange={set("morning")} className={field} />
              </label>
              <label className="block space-y-1">
                <span className="text-sm text-muted">Evening</span>
                <input type="time" value={form.evening} onChange={set("evening")} className={field} />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-sm text-muted">Time zone</span>
              <select value={timezone} onChange={set("timezone")} className={field}>
                {zones.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>

      <div className="flex gap-2">
        {step > 0 && (
          <button
            type="button"
            onClick={() => {
              setError("");
              setStep(step - 1);
            }}
            className="rounded-2xl border border-line bg-white px-5 py-3 font-semibold"
          >
            Back
          </button>
        )}
        <button type="submit" disabled={saving} className="flex-1 rounded-2xl bg-accent py-3 font-semibold text-white disabled:opacity-60">
          {saving ? "Setting up…" : step === TITLES.length - 1 ? "Start coaching" : "Next"}
        </button>
      </div>
    </form>
  );
}
