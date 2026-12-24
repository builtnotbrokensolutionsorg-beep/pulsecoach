import { localDate } from "@/lib/dates";

/** Due from their morning time for three hours, once a day. */
export function isDue(
  person: { timezone: string; check_in_morning_time: string; morning_nudge_on: string | null },
  now: Date = new Date(),
) {
  if (person.morning_nudge_on === localDate(person.timezone, now)) return false;
  let clock: string;
  try {
    clock = new Intl.DateTimeFormat("en-GB", { timeZone: person.timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  } catch {
    return false;
  }
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const late = minutes(clock) - minutes(person.check_in_morning_time);
  return late >= 0 && late < 180;
}
