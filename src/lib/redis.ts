import "server-only";

import { Redis } from "@upstash/redis";
import { serverEnv } from "@/lib/env";

// Upstash Redis (over HTTPS, works on Vercel), used for rate limits: src/server/rate-limit.ts.
// Env: UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN.

let client: Redis | null | undefined;

/** The Redis client, or null while the two Upstash settings are empty (local development). */
export function getRedis(): Redis | null {
  if (client === undefined) {
    try {
      client = new Redis({
        url: serverEnv.UPSTASH_REDIS_REST_URL,
        token: serverEnv.UPSTASH_REDIS_REST_TOKEN,
      });
    } catch {
      client = null;
    }
  }
  return client;
}
