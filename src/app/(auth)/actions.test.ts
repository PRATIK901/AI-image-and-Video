import { beforeEach, describe, expect, it, vi } from "vitest";

// "Email me a code": disposable inboxes, the sign-in limit and the Turnstile token.

const fake = vi.hoisted(() => ({
  siteKey: "1x00000000000000000000AA" as string | undefined,
  busy: null as { message: string; retryAfterSeconds: number } | null,
  otp: [] as { email: string; options: Record<string, unknown> }[],
  otpError: null as { code: string; status: number } | null,
}));

vi.mock("@/lib/env", () => ({
  publicEnv: {
    get NEXT_PUBLIC_TURNSTILE_SITE_KEY() {
      return fake.siteKey;
    },
    NEXT_PUBLIC_APP_URL: "https://app.example.com",
  },
}));
vi.mock("@/server/rate-limit", () => ({ signInSlowDown: async () => fake.busy }));
vi.mock("@/server/account", () => ({ afterSignInPath: async () => "/app" }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: {
      signInWithOtp: async (input: { email: string; options: Record<string, unknown> }) => {
        fake.otp.push(input);
        return { error: fake.otpError };
      },
    },
  }),
}));

const { sendEmailCode } = await import("./actions");

beforeEach(() => {
  fake.siteKey = "1x00000000000000000000AA";
  fake.busy = null;
  fake.otp = [];
  fake.otpError = null;
});

describe("sendEmailCode", () => {
  it("sends the code with the Turnstile token for Supabase to check", async () => {
    expect(await sendEmailCode("founder@glowlabs.in", "/app", "token-1")).toEqual({ ok: true });
    expect(fake.otp[0]).toMatchObject({
      email: "founder@glowlabs.in",
      options: { shouldCreateUser: true, captchaToken: "token-1" },
    });
  });

  it("refuses disposable inboxes before anything else", async () => {
    expect(await sendEmailCode("bot@mailinator.com", "/app", "token-1")).toEqual({
      error: expect.stringMatching(/Temporary \(disposable\) email addresses can't be used/),
    });
    expect(fake.otp).toEqual([]);
  });

  it("asks for the check when Turnstile is on, and explains a failed check", async () => {
    expect(await sendEmailCode("founder@glowlabs.in", "/app", null)).toEqual({
      error: expect.stringMatching(/finish the quick check/),
    });
    expect(fake.otp).toEqual([]);
    fake.otpError = { code: "captcha_failed", status: 400 };
    expect(await sendEmailCode("founder@glowlabs.in", "/app", "old")).toEqual({
      error: expect.stringMatching(/check didn't work/),
    });
  });

  it("works without a token while Turnstile isn't set up", async () => {
    fake.siteKey = undefined;
    expect(await sendEmailCode("founder@glowlabs.in", "/app")).toEqual({ ok: true });
    expect(fake.otp[0]!.options.captchaToken).toBeUndefined();
  });

  it("says slow down when too many codes were asked for", async () => {
    fake.busy = { message: "Too many sign-in codes were asked for.", retryAfterSeconds: 60 };
    expect(await sendEmailCode("founder@glowlabs.in", "/app", "token-1")).toEqual({
      error: "Too many sign-in codes were asked for.",
    });
    expect(fake.otp).toEqual([]);
  });
});
