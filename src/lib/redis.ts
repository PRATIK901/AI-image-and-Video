import "server-only";

// Upstash Redis, used for rate limits (e.g. max generations per minute per user).
// Env: UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN (serverEnv).
//
// TODO (rate-limit prompt): run `npm install @upstash/redis @upstash/ratelimit`, create
//   new Redis({ url, token }) and a Ratelimit with a sliding window, then implement rateLimit.

export type RateLimitResult = {
  /** true = allowed, false = too many requests. */
  success: boolean;
  /** Requests left in the current window. */
  remaining: number;
  /** When the window resets. */
  resetAt: Date;
};

/** Checks and counts one request for `identifier` (e.g. a user id or IP address). */
export const rateLimit: (
  identifier: string,
  options: { limit: number; windowSeconds: number },
) => Promise<RateLimitResult> = async () => {
  throw new Error("Not set up yet: src/lib/redis.ts rateLimit (see the TODO in that file).");
};
