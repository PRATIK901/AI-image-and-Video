// No zod here: this check runs in the landing-page hero, which must stay light. Same rules as
// zod's z.url({ protocol: http(s), hostname: z.regexes.domain }); src/lib/product-url.test.ts.

/** A domain with a dot, e.g. myshop.in (the same pattern as zod's `regexes.domain`). */
const domain = /^(?=.{1,253}$)([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;

/** Accepts "myshop.in/p/1" as well as "https://myshop.in/p/1". Returns null if invalid. */
export function normalizeProductUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withProtocol); // not URL.parse(): older iPhones (iOS 17) don't have it
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || !domain.test(url.hostname)) return null;
  // The URL parser ignores tabs and line breaks; drop them so the saved address is the one checked.
  return withProtocol.replace(/[\t\n\r]/g, "");
}
