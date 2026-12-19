// The ad library (/app/ads): its filters, sorts and page size. The filters live in the
// address (?product=…&language=…&tier=…&date=…&q=…&sort=…&show=…), so a filtered view can be
// bookmarked or shared with the team. Rules that use these: src/lib/ad-library.ts.

export const adLibrary = {
  /** Ads shown at first; "Show more" adds the same again. */
  pageSize: 24,
  /** Most ads one page shows. */
  maxShown: 240,
  /** Letters of a search. */
  maxSearch: 80,
} as const;

export const adSorts = [
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
  { id: "name", label: "Name A–Z" },
] as const;

export const adDateRanges = [
  { id: "all", label: "Any time", days: null },
  { id: "7d", label: "Last 7 days", days: 7 },
  { id: "30d", label: "Last 30 days", days: 30 },
  { id: "90d", label: "Last 90 days", days: 90 },
] as const;

/** An ad's state in the library, from its ads (main ad + variations). */
export const adStates = {
  rendering: { label: "Rendering" },
  ready: { label: "Ready" },
  failed: { label: "Needs retry" },
} as const;

export type AdSortId = (typeof adSorts)[number]["id"];
export type AdDateRangeId = (typeof adDateRanges)[number]["id"];
export type AdStateId = keyof typeof adStates;
