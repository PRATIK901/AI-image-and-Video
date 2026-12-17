import { isPlanId } from "@config/pricing";
import { siteConfig } from "@config/site";
import { normalizeProductUrl } from "@/lib/product-url";

// Where people are sent around sign-in. Used by src/proxy.ts, the auth pages and actions.

const { auth } = siteConfig;

/** Pages that need a signed-in user (src/proxy.ts sends everyone else to /login). */
export const protectedPrefixes = [auth.app.href, "/admin", auth.onboarding.href];

export function isProtectedPath(pathname: string): boolean {
  return protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Only allows a path on OUR site ("/app?url=…"). Anything else ("https://evil.com",
 * "//evil.com", "/\\evil.com") becomes the fallback, so a crafted ?next= link can't send a
 * user to another website after they sign in.
 */
export function safeNextPath(value: unknown, fallback: string = auth.app.href): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  const base = "http://same-site.invalid";
  try {
    const url = new URL(value, base);
    return url.origin === base ? `${url.pathname}${url.search}${url.hash}` : fallback;
  } catch {
    return fallback;
  }
}

/**
 * The dashboard, keeping a product link or plan picked before sign-up:
 * /signup?url=myshop.in/serum&plan=growth → /app?url=https%3A%2F%2Fmyshop.in%2Fserum&plan=growth
 * Invalid values are dropped.
 */
export function appHomeHref({ url, plan }: { url?: string | null; plan?: string | null }): string {
  const params = new URLSearchParams();
  const productUrl = url ? normalizeProductUrl(url) : null;
  if (productUrl) params.set("url", productUrl);
  if (isPlanId(plan)) params.set("plan", plan);
  const query = params.toString();
  return query ? `${auth.app.href}?${query}` : auth.app.href;
}

/** /login?next=… — come back to `next` after signing in. */
export function loginHref(next?: string): string {
  return next ? `${auth.login.href}?next=${encodeURIComponent(next)}` : auth.login.href;
}

/** /onboarding?next=… — finish onboarding, then go to `next`. */
export function onboardingHref(next: string): string {
  return `${auth.onboarding.href}?next=${encodeURIComponent(next)}`;
}
