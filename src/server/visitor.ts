import "server-only";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { serverEnv } from "@/lib/env";

// Who is asking: the visitor's IP address and keyed hashes, so we can count and compare
// visitors (rate limits, free trials, reports) without storing raw IPs or emails.

const ipAddress = z.union([z.ipv4(), z.ipv6()]);

/**
 * The visitor's IP address, or null (e.g. some local setups). On Vercel the first entry of
 * x-forwarded-for is the real visitor (Vercel sets the header itself).
 */
export async function requestIp(): Promise<string | null> {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = ipAddress.safeParse(forwarded || list.get("x-real-ip")?.trim());
  return ip.success ? ip.data : null;
}

/**
 * HMAC-SHA256 of `purpose:value` with WEBHOOK_SECRET (64 hex letters). The same value always
 * gives the same hash, but nobody without the secret can guess values back from it. Changing
 * WEBHOOK_SECRET changes every hash (old trial claims would no longer match).
 */
export function keyedHash(
  purpose: "report-ip" | "trial-ip" | "trial-email" | "trial-google" | "unsubscribe",
  value: string,
) {
  return createHmac("sha256", serverEnv.WEBHOOK_SECRET).update(`${purpose}:${value}`).digest("hex");
}
