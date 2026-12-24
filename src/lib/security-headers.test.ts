import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders, type HeaderSources } from "./security-headers";

const production: HeaderSources = {
  appUrl: "https://yourbrand.in",
  supabaseUrl: "https://abcd.supabase.co",
  mediaUrl: "https://media.yourbrand.in/",
  r2AccountId: "0123abcd",
  posthogHost: "https://us.i.posthog.com",
  sentryDsn: "https://publickey@o123.ingest.us.sentry.io/456",
  dev: false,
};
const directive = (policy: string, name: string) =>
  policy.split("; ").find((part) => part.startsWith(`${name} `)) ?? "";

describe("contentSecurityPolicy", () => {
  const policy = contentSecurityPolicy(production);

  it("blocks framing, plugins, <base> tricks and forms posting to unknown sites", () => {
    expect(directive(policy, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(directive(policy, "object-src")).toBe("object-src 'none'");
    expect(directive(policy, "base-uri")).toBe("base-uri 'self'");
    expect(directive(policy, "form-action")).toBe(
      "form-action 'self' https://abcd.supabase.co https://accounts.google.com",
    );
    expect(policy).toContain("upgrade-insecure-requests");
  });

  it("lets the browser talk only to our own services", () => {
    expect(directive(policy, "connect-src")).toBe(
      "connect-src 'self' https://abcd.supabase.co wss://abcd.supabase.co https://media.yourbrand.in https://*.0123abcd.r2.cloudflarestorage.com https://0123abcd.r2.cloudflarestorage.com https://us.i.posthog.com https://us-assets.i.posthog.com https://o123.ingest.us.sentry.io https://challenges.cloudflare.com",
    );
    expect(directive(policy, "script-src")).toBe(
      "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://us-assets.i.posthog.com",
    );
    expect(directive(policy, "media-src")).toBe(
      "media-src 'self' blob: https://media.yourbrand.in",
    );
  });

  it("never puts the Sentry key (the DSN's user part) into the header", () => {
    expect(policy).not.toContain("publickey");
  });

  it("leaves out services that aren't set up, and wrong values", () => {
    const bare = contentSecurityPolicy({
      ...production,
      mediaUrl: null,
      posthogHost: null,
      sentryDsn: "not a url",
      r2AccountId: "evil.com/x",
    });
    expect(directive(bare, "connect-src")).toBe(
      "connect-src 'self' https://abcd.supabase.co wss://abcd.supabase.co https://challenges.cloudflare.com",
    );
    expect(bare).not.toContain("null");
  });

  it("allows eval only in development, and doesn't force https on localhost", () => {
    const dev = contentSecurityPolicy({
      ...production,
      appUrl: "http://localhost:3000",
      dev: true,
    });
    expect(directive(dev, "script-src")).toContain("'unsafe-eval'");
    expect(dev).not.toContain("upgrade-insecure-requests");
    expect(directive(policy, "script-src")).not.toContain("'unsafe-eval'");
  });
});

describe("securityHeaders", () => {
  it("sends HSTS, no framing, no sniffing, a strict referrer and no unused features", () => {
    const headers = Object.fromEntries(
      securityHeaders(production).map((header) => [header.key, header.value]),
    );
    expect(headers).toMatchObject({
      "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    });
    expect(headers["Permissions-Policy"]).toContain("camera=()");
    expect(headers["Content-Security-Policy"]).toBe(contentSecurityPolicy(production));
  });
});
