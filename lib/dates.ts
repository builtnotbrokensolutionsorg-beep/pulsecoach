export function isTimeZone(zone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** The calendar day (YYYY-MM-DD) it is, or was, in the given time zone. */
export function localDate(zone: string, at: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: isTimeZone(zone) ? zone : "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

/** "08:00:00" -> "8:00 AM" */
export function formatTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function formatDay(day: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(
    new Date(`${day}T12:00:00Z`),
  );
}

/** The hour (0 to 23) on the clock in the given time zone. */
export function localHour(zone: string, at: Date = new Date()) {
  return Number(
    new Intl.DateTimeFormat("en-US", { timeZone: isTimeZone(zone) ? zone : "UTC", hour: "2-digit", hourCycle: "h23" }).format(at),
  );
}
