import { z } from "zod";
import {
  adDateRanges,
  adLibrary,
  adSorts,
  type AdDateRangeId,
  type AdStateId,
} from "@config/ad-library";
import { adTiers } from "@config/pricing";
import { scriptLanguageIds } from "@config/scripts";

// The ad library's rules (/app/ads): reading its filters from the address, an ad's state,
// and the search pattern. Pure: used by the page (server), the filter bar (browser) and tests.

const ids = <T extends readonly { id: string }[]>(items: T) =>
  items.map((item) => item.id) as [T[number]["id"], ...T[number]["id"][]];

/** Filters of the library. Anything odd in the address falls back to "all". */
export const adFiltersSchema = z.object({
  product: z.uuid().optional().catch(undefined),
  language: z.enum(scriptLanguageIds).optional().catch(undefined),
  tier: z.enum(ids(adTiers)).optional().catch(undefined),
  date: z.enum(ids(adDateRanges)).catch("all"),
  q: z
    .string()
    .transform((text) => text.trim().replace(/\s+/g, " ").slice(0, adLibrary.maxSearch))
    .catch(""),
  sort: z.enum(ids(adSorts)).catch("newest"),
  show: z.coerce
    .number()
    .int()
    .min(adLibrary.pageSize)
    .max(adLibrary.maxShown)
    .catch(adLibrary.pageSize),
});

export type AdFilters = z.output<typeof adFiltersSchema>;

/** The filters in a page's search params (`?tier=hd&q=serum`; repeated keys use the first). */
export function readAdFilters(params: Record<string, string | string[] | undefined>): AdFilters {
  const first = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  return adFiltersSchema.parse({ date: "all", q: "", sort: "newest", show: undefined, ...first });
}

/** Whether any filter or search is on (the empty state then says "no matches"). */
export const isFiltered = (filters: AdFilters) =>
  Boolean(filters.product || filters.language || filters.tier || filters.q) ||
  filters.date !== "all";

/** The address of the library with these filters (defaults left out, so links stay short). */
export function adFiltersQuery(filters: Partial<AdFilters>) {
  const query = new URLSearchParams();
  if (filters.product) query.set("product", filters.product);
  if (filters.language) query.set("language", filters.language);
  if (filters.tier) query.set("tier", filters.tier);
  if (filters.date && filters.date !== "all") query.set("date", filters.date);
  if (filters.q) query.set("q", filters.q);
  if (filters.sort && filters.sort !== "newest") query.set("sort", filters.sort);
  if (filters.show && filters.show !== adLibrary.pageSize) query.set("show", String(filters.show));
  return query.toString();
}

/** The earliest creation time a date filter allows, or null for "any time". */
export function createdSince(range: AdDateRangeId, now: Date) {
  const days = adDateRanges.find((item) => item.id === range)?.days ?? null;
  return days === null ? null : new Date(now.getTime() - days * 86_400_000).toISOString();
}

/** A search as a case-insensitive LIKE pattern: the user's % _ \ match themselves. */
export const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;

/** A value inside a PostgREST or() filter: in double quotes, with " and \ escaped. */
export const filterValue = (value: string) => `"${value.replace(/["\\]/g, (char) => `\\${char}`)}"`;

/** An ad's badge: still being made → rendering; else one failed → failed; else ready. */
export function adState(statuses: string[]): AdStateId {
  if (statuses.some((status) => ["queued", "generating", "rendering"].includes(status))) {
    return "rendering";
  }
  if (statuses.some((status) => status === "failed")) return "failed";
  return "ready";
}
