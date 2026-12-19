// Dates and numbers on the admin pages (India time).

/** "19 Dec 2026". */
export const adminDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** "19 Dec 2026, 3:04 pm". */
export const adminDateTime = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** 1234 → "1,234". */
export const adminNumber = (value: number) => value.toLocaleString("en-IN");

/** A page's query string with `page` changed (for Previous / Next links). */
export function pageQuery(params: Record<string, string | undefined>, page: number) {
  const query = new URLSearchParams(
    Object.entries({ ...params, page: page > 0 ? String(page) : undefined }).filter(
      (entry): entry is [string, string] => Boolean(entry[1]),
    ),
  );
  return query.toString();
}

/** The `page` number from the address (0 when missing or wrong). */
export function readPage(value: unknown) {
  const page = typeof value === "string" ? Number.parseInt(value, 10) : 0;
  return Number.isFinite(page) && page > 0 ? Math.min(page, 1000) : 0;
}
