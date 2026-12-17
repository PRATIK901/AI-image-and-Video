import { z } from "zod";

// A real web address: http(s) + a domain with a dot (e.g. myshop.in).
const productUrl = z.url({ protocol: /^https?$/, hostname: z.regexes.domain });

/** Accepts "myshop.in/p/1" as well as "https://myshop.in/p/1". Returns null if invalid. */
export function normalizeProductUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const result = productUrl.safeParse(withProtocol);
  return result.success ? result.data : null;
}
