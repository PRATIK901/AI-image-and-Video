import { describe, expect, it } from "vitest";
import { rateLimits } from "@config/limits";
import { createMemoryLimiter, slowDownMessage, waitText } from "./rate-limit";

describe("slow down messages", () => {
  it("rounds the wait up to whole minutes or hours", () => {
    expect(waitText(5)).toBe("about 1 minute");
    expect(waitText(61)).toBe("about 2 minutes");
    expect(waitText(59 * 60)).toBe("about 59 minutes");
    expect(waitText(60 * 60)).toBe("about 1 hour");
    expect(waitText(90 * 60)).toBe("about 2 hours");
  });

  it("says what was done and how long to wait", () => {
    expect(slowDownMessage("generate", 300)).toBe(
      "Slow down a little: you've started a lot of ads and images in the last hour. Please wait about 5 minutes and try again.",
    );
    expect(slowDownMessage("signIn", 30)).toMatch(/sign-in codes.*about 1 minute/);
  });

  it("gives paid plans more room than the trial, and offices more than one person", () => {
    for (const rule of Object.values(rateLimits)) {
      const { trial, starter, growth, agency } = rule.perUser;
      expect(trial).toBeLessThan(starter);
      expect(starter).toBeLessThan(growth);
      expect(growth).toBeLessThan(agency);
      expect(rule.perIp).toBeGreaterThanOrEqual(agency);
    }
  });
});

describe("createMemoryLimiter", () => {
  it("allows `limit` requests per window, then says when the window ends", () => {
    let now = 1_000_000;
    const limiter = createMemoryLimiter(() => now);
    expect(limiter.hit("a", 2, 60)).toEqual({ ok: true });
    expect(limiter.hit("a", 2, 60)).toEqual({ ok: true });
    now += 15_000;
    expect(limiter.hit("a", 2, 60)).toEqual({ ok: false, retryAfterSeconds: 45 });
    expect(limiter.hit("b", 2, 60)).toEqual({ ok: true }); // other keys count on their own
    now += 45_000;
    expect(limiter.hit("a", 2, 60)).toEqual({ ok: true }); // a new window
  });
});
