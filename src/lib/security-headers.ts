// Security headers for every page, route and file the app serves (next.config.ts → headers()).
//
// Content Security Policy WITHOUT nonces (node_modules/next/dist/docs/app/guides/
// content-security-policy.md): a nonce needs every page rendered per request, which doesn't work
// with Cache Components' prerendered shells, so inline scripts stay allowed ('unsafe-inline';
// Next.js needs them). What the policy still blocks: scripts, frames and plugins from other sites,
// framing our pages (clickjacking), <base> tricks, forms posting elsewhere, and the browser
// talking to any server not listed here. A NEW outside service used from the browser (a script,
// an API call, a frame, a media host) must be added here, or the browser blocks it.
// Plain code with no Next.js imports: next.config.ts imports it.

export type HeaderSources = {
  /** NEXT_PUBLIC_APP_URL (https in production: then insecure requests are upgraded). */
  appUrl: string;
  /** NEXT_PUBLIC_SUPABASE_URL: API, sign-in and live updates (WebSocket). */
  supabaseUrl: string | null;
  /** R2_PUBLIC_URL: videos, posters and pictures. */
  mediaUrl: string | null;
  /**
   * R2_ACCOUNT_ID: browser uploads go straight to R2 with a signed link, to
   * <bucket>.<id>.r2.cloudflarestorage.com (the AWS library puts the bucket in the host name).
   */
  r2AccountId: string | null;
  /** NEXT_PUBLIC_POSTHOG_HOST (only used after "Accept analytics"). */
  posthogHost: string | null;
  /** NEXT_PUBLIC_SENTRY_DSN: error reports go to its host. */
  sentryDsn: string | null;
  /** `next dev`: React needs eval() for its error overlay. */
  dev: boolean;
};

/** Cloudflare Turnstile (the sign-in form's bot check): its script and its frame. */
const TURNSTILE = "https://challenges.cloudflare.com";
/** Google sign-in: without JavaScript the form's redirect goes Supabase → Google. */
const GOOGLE_SIGN_IN = "https://accounts.google.com";

function originOf(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

const list = (...sources: (string | null | false)[]) =>
  [...new Set(sources.filter((source): source is string => Boolean(source)))].join(" ");

export function contentSecurityPolicy(sources: HeaderSources): string {
  const supabase = originOf(sources.supabaseUrl);
  const realtime = supabase?.replace(/^http/, "ws") ?? null;
  const media = originOf(sources.mediaUrl);
  const r2 =
    sources.r2AccountId && /^[a-z0-9]+$/i.test(sources.r2AccountId)
      ? `${sources.r2AccountId}.r2.cloudflarestorage.com`
      : null;
  const posthog = originOf(sources.posthogHost);
  // PostHog's static files (e.g. https://us-assets.i.posthog.com next to https://us.i.posthog.com)
  const posthogAssets =
    posthog?.replace(/^https:\/\/([a-z]+)\.i\.posthog\.com$/, "https://$1-assets.i.posthog.com") ??
    null;
  const sentry = originOf(sources.sentryDsn); // the DSN's host, without its key
  const https = !sources.dev && sources.appUrl.startsWith("https://");

  const directives: [string, string][] = [
    ["default-src", "'self'"],
    [
      "script-src",
      list("'self'", "'unsafe-inline'", sources.dev && "'unsafe-eval'", TURNSTILE, posthogAssets),
    ],
    ["style-src", "'self' 'unsafe-inline'"],
    ["img-src", list("'self'", "data:", "blob:", media, supabase)],
    ["media-src", list("'self'", "blob:", media)],
    ["font-src", "'self' data:"],
    [
      "connect-src",
      list(
        "'self'",
        supabase,
        realtime,
        media,
        r2 && `https://*.${r2}`,
        r2 && `https://${r2}`,
        posthog,
        posthogAssets,
        sentry,
        TURNSTILE,
      ),
    ],
    ["frame-src", TURNSTILE],
    ["worker-src", "'self' blob:"],
    ["manifest-src", "'self'"],
    ["object-src", "'none'"],
    ["base-uri", "'self'"],
    ["form-action", list("'self'", supabase, GOOGLE_SIGN_IN)],
    ["frame-ancestors", "'none'"],
  ];
  const policy = directives.map(([name, value]) => `${name} ${value}`);
  if (https) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

/** Every header, for `headers()` in next.config.ts. */
export function securityHeaders(sources: HeaderSources) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(sources) },
    // HTTPS only, for 2 years, also on subdomains (browsers ignore it on plain http://localhost)
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    // no other site may show our pages in a frame (also said by frame-ancestors above)
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // other sites see only our domain, never the page address (it may hold ids)
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // features we never use stay off (change `payment` when a payment company is added)
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), usb=(), payment=(), browsing-topics=()",
    },
    // pages we open in a new tab can't reach back into ours (popups still work)
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  ];
}
