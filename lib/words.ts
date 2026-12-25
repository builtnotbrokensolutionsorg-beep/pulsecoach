// The cheerful things the app says. Praise is for showing up, never for a weight or eating less.

export function greeting(hour: number) {
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

const named = (name: string | null) => (name ? `, ${name}` : "");

/** Shown after something on today's list is ticked. */
export function cheer(done: number, total: number, name: string | null) {
  if (total > 0 && done >= total) return `You did everything on today's list${named(name)}! I'm so proud of you.`;
  if (done === 1) return `Well done${named(name)}! You've made a lovely start.`;
  return `Brilliant${named(name)}! That's ${done} done. You're doing so well.`;
}

/** True on Christmas Eve and Christmas Day. `day` is YYYY-MM-DD where the person is. */
export const isChristmas = (day: string) => day.endsWith("-12-24") || day.endsWith("-12-25");

/** What Biscuit says before anything has happened. Never about what was missed. */
export function buddyHello(now: { hour: number; name: string | null; christmas: boolean }) {
  if (now.christmas) return `Merry Christmas${named(now.name)}! I'm Biscuit, and I'm so happy to see you.`;
  if (now.hour < 12) return `Good morning${named(now.name)}! I'm Biscuit. I've been waiting to see you.`;
  if (now.hour < 18) return `Hi${named(now.name)}! It's lovely to see you.`;
  return `Good evening${named(now.name)}! Every little bit you did today counts.`;
}

export const SAVED_CHEER = "Well done for checking in. Looking after yourself counts.";

/** The message waiting in the chat each morning. Built from the data, so it costs nothing to make. */
export function morningMessage(day: {
  name: string | null;
  hour: number;
  todo: string[];
  doneYesterday: number;
  streak: number;
}) {
  const lines = [`${greeting(day.hour)}${named(day.name)}! ☀️`];

  if (day.streak >= 2) lines.push(`That's ${day.streak} days in a row. You should feel proud.`);
  else if (day.doneYesterday > 0) lines.push("You did well yesterday.");
  else lines.push("Today is a fresh start, and I'm glad you're here.");

  if (day.todo.length) {
    lines.push("", "Today's little list:", ...day.todo.map((title) => `• ${title}`), "", "Tap Today when you've done one.");
  } else {
    lines.push("", "How are you feeling this morning?");
  }
  return lines.join("\n");
}
