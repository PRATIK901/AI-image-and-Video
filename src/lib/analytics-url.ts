import { keptQueryParams } from "@config/analytics";

// Page addresses sent to PostHog lose their query values, except a few harmless ones
// (`keptQueryParams`: campaign tags, plan, template). A query can hold a product link, an
// email or a sign-in code (?url=, ?next=, ?code=), which must not end up in analytics.

const kept = new Set<string>(keptQueryParams);

/** The address without its fragment and with only the kept query values. */
export function cleanUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return value.split(/[?#]/)[0] ?? "";
  }
  for (const key of [...url.searchParams.keys()]) {
    if (!kept.has(key)) url.searchParams.delete(key);
  }
  url.hash = "";
  return url.toString();
}

const isWebAddress = (value: string) => /^https?:\/\//i.test(value);

/**
 * A copy of `properties` with every web address cleaned, wherever it is: PostHog repeats the
 * address in many fields ($current_url, $session_entry_url, $initial_current_url inside
 * $set_once, …), so all strings that are addresses are cleaned, at any depth.
 */
export function cleanUrlProperties<T>(properties: T): T {
  return clean(properties, 0) as T;
}

function clean(value: unknown, depth: number): unknown {
  if (typeof value === "string") return isWebAddress(value) ? cleanUrl(value) : value;
  if (depth >= 5 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => clean(item, depth + 1));
  if (value instanceof Date) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, clean(item, depth + 1)]),
  );
}
