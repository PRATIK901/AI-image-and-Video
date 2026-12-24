import { rateLimits, type RateAction } from "@config/limits";

// Rate-limit helpers without network: the friendly "slow down" texts and the in-memory
// limiter used while Upstash isn't set up (local development). The real limits:
// src/server/rate-limit.ts.

export type LimitVerdict = { ok: true } | { ok: false; retryAfterSeconds: number };

/** "about 1 minute", "about 25 minutes", "about 2 hours". */
export function waitText(seconds: number): string {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  if (minutes < 60) return `about ${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = Math.ceil(minutes / 60);
  return `about ${hours} hour${hours === 1 ? "" : "s"}`;
}

/** The message people see when they hit a limit. */
export function slowDownMessage(
  action: RateAction | "signIn" | "contact",
  retryAfterSeconds: number,
): string {
  const wait = waitText(retryAfterSeconds);
  if (action === "signIn") {
    return `Too many sign-in codes were asked for. Please wait ${wait} and try again.`;
  }
  if (action === "contact") {
    return `You've sent us several messages already. Please wait ${wait} and try again, or email us.`;
  }
  return `Slow down a little: you've ${rateLimits[action].did} in the last hour. Please wait ${wait} and try again.`;
}

/**
 * Counts requests per key in fixed windows, in this server's memory. Only a stand-in for
 * Upstash: every server instance counts on its own and forgets on restart.
 */
export function createMemoryLimiter(now: () => number = Date.now) {
  const windows = new Map<string, { count: number; resetAt: number }>();
  return {
    hit(key: string, limit: number, windowSeconds: number): LimitVerdict {
      const time = now();
      let entry = windows.get(key);
      if (!entry || entry.resetAt <= time) {
        // Drop finished windows now and then, so the map doesn't grow forever.
        if (windows.size > 10_000) {
          for (const [old, value] of windows) if (value.resetAt <= time) windows.delete(old);
        }
        entry = { count: 0, resetAt: time + windowSeconds * 1000 };
        windows.set(key, entry);
      }
      entry.count += 1;
      if (entry.count <= limit) return { ok: true };
      return { ok: false, retryAfterSeconds: Math.ceil((entry.resetAt - time) / 1000) };
    },
  };
}
