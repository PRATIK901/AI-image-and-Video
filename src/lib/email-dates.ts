// Dates for scheduled emails, in India time (UTC+5:30, no daylight saving). No network here.

const IST_MS = (5 * 60 + 30) * 60_000;

/** The day of the month in India right now (1–31). */
export function indiaDayOfMonth(now: Date): number {
  return new Date(now.getTime() + IST_MS).getUTCDate();
}

/** Last month in India time: its start and end (as instants), "November 2026" and "2026-11". */
export function previousIndiaMonth(now: Date) {
  const india = new Date(now.getTime() + IST_MS);
  const year = india.getUTCFullYear();
  const month = india.getUTCMonth(); // this month (0–11)
  const start = Date.UTC(year, month - 1, 1) - IST_MS;
  const end = Date.UTC(year, month, 1) - IST_MS;
  const first = new Date(Date.UTC(year, month - 1, 1));
  return {
    from: new Date(start),
    to: new Date(end),
    label: first.toLocaleDateString("en-IN", { timeZone: "UTC", month: "long", year: "numeric" }),
    key: `${first.getUTCFullYear()}-${String(first.getUTCMonth() + 1).padStart(2, "0")}`,
  };
}

/** A number that changes every `days` days (keys of "at most once per N days" emails). */
export const periodNumber = (now: Date, days: number) =>
  Math.floor(now.getTime() / (days * 86_400_000));
