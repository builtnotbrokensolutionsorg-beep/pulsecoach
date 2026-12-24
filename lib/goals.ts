import type { Category } from "@/lib/missions";

type Goal = {
  id: string;
  label: string;
  blurb: string;
  missions: { title: string; category: Category }[];
};

/** Goal tracks and the three small missions each one starts with. */
export const GOALS: Goal[] = [
  {
    id: "weight_loss",
    label: "Lose weight",
    blurb: "Steady habits, one day at a time",
    missions: [
      { title: "Take a 10-minute easy walk", category: "movement" },
      { title: "Add a vegetable or fruit to one meal", category: "meal" },
      { title: "Drink a glass of water before lunch", category: "habit" },
    ],
  },
  {
    id: "eat_better",
    label: "Eat better",
    blurb: "Meals that leave you feeling good",
    missions: [
      { title: "Add a vegetable or fruit to one meal", category: "meal" },
      { title: "Sit down for one unhurried meal", category: "meal" },
      { title: "Drink a glass of water before lunch", category: "habit" },
    ],
  },
  {
    id: "move_more",
    label: "Move more",
    blurb: "Build movement into your day",
    missions: [
      { title: "Take a 10-minute easy walk", category: "movement" },
      { title: "Stretch for 5 minutes", category: "movement" },
      { title: "Stand up and move once this afternoon", category: "habit" },
    ],
  },
  {
    id: "sleep_better",
    label: "Sleep better",
    blurb: "Calmer evenings, rested mornings",
    missions: [
      { title: "Get some daylight in the morning", category: "habit" },
      { title: "Put screens away 30 minutes before bed", category: "sleep" },
      { title: "Lights out at your planned bedtime", category: "sleep" },
    ],
  },
  {
    id: "rehab",
    label: "Recovery and rehab",
    blurb: "Keep up with what your provider gave you",
    missions: [
      { title: "Do the exercises your provider gave you", category: "rehab" },
      { title: "Note how you feel afterwards", category: "habit" },
      { title: "Take a short, comfortable walk if you're cleared to", category: "movement" },
    ],
  },
  {
    id: "glp1",
    label: "GLP-1 support",
    blurb: "Stay on track alongside your prescription",
    missions: [
      { title: "Take medication as your provider directed", category: "med" },
      { title: "Include protein with one meal", category: "meal" },
      { title: "Note how you feel after eating", category: "habit" },
    ],
  },
];

export const findGoal = (id: unknown) => GOALS.find((g) => g.id === id);
