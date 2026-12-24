export const CATEGORIES = [
  { id: "movement", label: "Movement" },
  { id: "meal", label: "Meals" },
  { id: "sleep", label: "Sleep" },
  { id: "med", label: "Medication" },
  { id: "rehab", label: "Rehab" },
  { id: "habit", label: "Habits" },
] as const;

export type Category = (typeof CATEGORIES)[number]["id"];

export const isCategory = (value: unknown): value is Category => CATEGORIES.some((c) => c.id === value);

export type Mission = {
  id: string;
  title: string;
  category: Category;
  completed: boolean;
  source_label: string | null;
};
