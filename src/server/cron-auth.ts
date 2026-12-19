import "server-only";

import { timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/env";

/** True when the request carries "Authorization: Bearer <CRON_SECRET>" (Vercel Cron sends it). */
export function isCronRequest(request: Request): boolean {
  const expected = Buffer.from(`Bearer ${serverEnv.CRON_SECRET}`);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
