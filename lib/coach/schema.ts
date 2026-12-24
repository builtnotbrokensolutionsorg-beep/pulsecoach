import { z } from "zod";
import { CATEGORIES, type Category } from "@/lib/missions";

const LOG_TYPES = ["meal", "workout", "weight", "sleep", "symptom", "bp", "medication", "steps"] as const;
const categories = CATEGORIES.map((c) => c.id) as [Category, ...Category[]];

// The shape Claude is asked for. Length and range limits are checked separately below.
const number = z.number().nullable();
const text = z.string().nullable();

const logHealth = z.object({
  type: z.literal("log_health"),
  payload: z.object({
    log_type: z.enum(LOG_TYPES),
    value_numeric: number,
    unit: text,
    summary_text: z.string(),
    calories: number,
    protein_g: number,
    carbs_g: number,
    fat_g: number,
    severity_1_10: number,
    notes: text,
  }),
});
const toggleMission = z.object({
  type: z.literal("toggle_mission"),
  payload: z.object({ mission_id: z.string(), completed: z.boolean() }),
});
const createReminder = z.object({
  type: z.literal("create_reminder"),
  payload: z.object({
    label: z.string(),
    schedule_type: z.enum(["once", "daily", "weekly"]),
    days_of_week: z.array(z.number()),
    time_local: z.string(),
  }),
});
const createPlan = z.object({
  type: z.literal("create_plan"),
  payload: z.object({
    title: z.string(),
    summary: z.string(),
    duration_days: number,
    missions: z.array(z.object({ title: z.string(), category: z.enum(categories) })),
  }),
});

export const coachOutput = z.object({
  reply_text: z.string(),
  actions: z.array(z.union([logHealth, toggleMission, createReminder, createPlan])),
  card: z.object({ title: z.string(), subtitle: z.string() }).nullable(),
});

// What the app accepts. Anything outside these limits is dropped before it reaches the database.
const amount = z.number().min(0).max(1_000_000).nullish().transform((v) => v ?? null);
const short = (max: number) => z.string().trim().min(1).transform((v) => v.slice(0, max));
const optionalText = (max: number) => z.string().nullish().transform((v) => v?.trim().slice(0, max) || null);

export const safeAction = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("log_health"),
    payload: z.object({
      log_type: z.enum(LOG_TYPES),
      value_numeric: amount,
      unit: optionalText(20),
      summary_text: short(200),
      calories: amount,
      protein_g: amount,
      carbs_g: amount,
      fat_g: amount,
      severity_1_10: z.number().int().min(1).max(10).nullish().catch(null).transform((v) => v ?? null),
      notes: optionalText(500),
    }),
  }),
  z.object({
    type: z.literal("toggle_mission"),
    payload: z.object({ mission_id: z.string(), completed: z.boolean() }),
  }),
  z.object({
    type: z.literal("create_reminder"),
    payload: z.object({
      label: short(120),
      schedule_type: z.enum(["once", "daily", "weekly"]),
      days_of_week: z.array(z.number().int().min(0).max(6)).max(7).catch([]),
      time_local: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    }),
  }),
  z.object({
    type: z.literal("create_plan"),
    payload: z.object({
      title: short(80),
      summary: short(600),
      duration_days: z.number().int().min(1).max(365).nullish().catch(null).transform((v) => v ?? null),
      missions: z.array(z.object({ title: short(120), category: z.enum(categories) })).min(1).transform((m) => m.slice(0, 6)),
    }),
  }),
]);

export type SafeAction = z.infer<typeof safeAction>;
