import { describe, expect, it } from "vitest";
import { productionProblems } from "./production-env";

const good = {
  NEXT_PUBLIC_APP_URL: "https://yourbrand.vercel.app",
  NEXT_PUBLIC_SUPABASE_URL: "https://prodref.supabase.co",
  R2_PUBLIC_URL: "https://files.yourbrand.in",
  R2_BUCKET: "yourbrand-media-prod",
  ADMIN_EMAIL: "owner@example.com",
  ADMIN_EMAILS: "owner@example.com",
  RESEND_API_KEY: "re_123",
  EMAIL_FROM: "YourBrand <hello@yourbrand.in>",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAA",
  NEXT_PUBLIC_SENTRY_DSN: "https://key@o1.ingest.sentry.io/1",
  NEXT_PUBLIC_POSTHOG_KEY: "phc_123",
  WEBHOOK_SECRET: "p".repeat(64),
  CRON_SECRET: "q".repeat(64),
  WORKER_SECRET: "r".repeat(64),
};
const keys = (values: Record<string, string>, dev = {}) =>
  productionProblems(values, dev).map((problem) => `${problem.level}:${problem.key}`);

describe("productionProblems", () => {
  it("is happy with complete production settings", () => {
    expect(productionProblems(good)).toEqual([]);
  });

  it("refuses local addresses, a trailing slash and the test-only switches", () => {
    expect(
      keys({
        ...good,
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
        R2_PUBLIC_URL: "",
        WEBHOOK_BASE_URL: "https://random.trycloudflare.com",
        E2E_FAKE_SERVICES_URL: "http://127.0.0.1:4010",
      }),
    ).toEqual([
      "error:NEXT_PUBLIC_APP_URL",
      "error:R2_PUBLIC_URL",
      "error:WEBHOOK_BASE_URL",
      "error:E2E_FAKE_SERVICES_URL",
    ]);
    expect(keys({ ...good, NEXT_PUBLIC_APP_URL: "https://yourbrand.vercel.app/" })).toEqual([
      "error:NEXT_PUBLIC_APP_URL",
    ]);
  });

  it("needs an admin, and warns about the r2.dev address and missing optional services", () => {
    expect(
      keys({
        ...good,
        ADMIN_EMAIL: "",
        ADMIN_EMAILS: "",
        R2_PUBLIC_URL: "https://pub-123.r2.dev",
        EMAIL_FROM: "",
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
        NEXT_PUBLIC_SENTRY_DSN: "",
        NEXT_PUBLIC_POSTHOG_KEY: "",
      }),
    ).toEqual([
      "warning:R2_PUBLIC_URL",
      "error:ADMIN_EMAILS",
      "warning:EMAIL_FROM",
      "warning:NEXT_PUBLIC_TURNSTILE_SITE_KEY",
      "warning:NEXT_PUBLIC_SENTRY_DSN",
      "warning:NEXT_PUBLIC_POSTHOG_KEY",
    ]);
    expect(keys({ ...good, RESEND_API_KEY: "", EMAIL_FROM: "" })).toEqual([
      "warning:RESEND_API_KEY",
    ]);
    // admins set, but no address for the contact-form and feedback emails
    expect(keys({ ...good, ADMIN_EMAIL: "" })).toEqual(["warning:ADMIN_EMAIL"]);
  });

  it("spots values copied from development (.env.local)", () => {
    const dev = {
      NEXT_PUBLIC_SUPABASE_URL: good.NEXT_PUBLIC_SUPABASE_URL,
      R2_BUCKET: good.R2_BUCKET,
      CRON_SECRET: good.CRON_SECRET,
      WEBHOOK_SECRET: "different",
    };
    expect(keys(good, dev)).toEqual([
      "warning:NEXT_PUBLIC_SUPABASE_URL",
      "warning:R2_BUCKET",
      "error:CRON_SECRET",
    ]);
  });
});
