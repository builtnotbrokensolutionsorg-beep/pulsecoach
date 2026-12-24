import { parseWeight } from "@/lib/onboarding";

export type SyncInput = { weight: string; weightUnit: string; sleep: string; steps: string; bp: string };

export type SyncEntry = {
  log_type: "weight" | "sleep" | "steps" | "bp";
  value_numeric: number;
  unit: string;
  summary_text: string;
};

/** Turns the Quick Daily Sync boxes into log rows. Blank boxes are skipped. */
export function parseSync(input: SyncInput): { entries: SyncEntry[] } | { error: string } {
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const entries: SyncEntry[] = [];

  const unit = input?.weightUnit === "kg" ? "kg" : "lb";
  const weight = parseWeight(text(input?.weight), unit);
  if (weight === null) return { error: `That weight doesn't look right in ${unit}.` };
  if (weight !== undefined) {
    entries.push({ log_type: "weight", value_numeric: weight, unit, summary_text: `${weight} ${unit}` });
  }

  const sleepText = text(input?.sleep).replace(",", ".");
  if (sleepText) {
    const sleep = Number(sleepText);
    if (!Number.isFinite(sleep) || sleep < 0 || sleep > 24) return { error: "Sleep should be between 0 and 24 hours." };
    entries.push({ log_type: "sleep", value_numeric: sleep, unit: "h", summary_text: `${sleep} h` });
  }

  const stepsText = text(input?.steps).replace(/[,\s]/g, "");
  if (stepsText) {
    const steps = Number(stepsText);
    if (!Number.isInteger(steps) || steps < 0 || steps > 200000) return { error: "Steps should be a whole number." };
    entries.push({ log_type: "steps", value_numeric: steps, unit: "steps", summary_text: `${steps} steps` });
  }

  const bpText = text(input?.bp);
  if (bpText) {
    const match = /^(\d{2,3})\s*\/\s*(\d{2,3})$/.exec(bpText);
    const [top, bottom] = match ? [Number(match[1]), Number(match[2])] : [0, 0];
    if (top < 50 || top > 300 || bottom < 30 || bottom > 200 || top <= bottom) {
      return { error: "Enter blood pressure like 120/80." };
    }
    // One numeric column: the top number goes there, both are kept in the text.
    entries.push({ log_type: "bp", value_numeric: top, unit: "mmHg", summary_text: `${top}/${bottom}` });
  }

  return entries.length ? { entries } : { error: "Fill in at least one box." };
}
