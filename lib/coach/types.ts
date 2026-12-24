export const INTENTS = ["text", "meal_log", "workout_log", "sleep", "menu_pick", "checkin"] as const;
export type Intent = (typeof INTENTS)[number];
export const isIntent = (value: unknown): value is Intent => INTENTS.includes(value as Intent);

export type Receipt = { type: "log_health" | "toggle_mission" | "create_reminder" | "create_plan"; label: string };
export type Card = { title: string; subtitle: string };

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageUrl: string | null;
  card: Card | null;
  receipts: Receipt[];
};

export const LIMITS = { text: 2000, imageBytes: 5 * 1024 * 1024 };
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];
