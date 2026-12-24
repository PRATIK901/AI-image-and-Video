import "server-only";

import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import {
  contactLimits,
  rateLimits,
  signInLimits,
  type LimitTier,
  type RateAction,
} from "@config/limits";
import { isPlanId } from "@config/pricing";
import { normalizeEmail } from "@/lib/email-rules";
import { createMemoryLimiter, slowDownMessage, type LimitVerdict } from "@/lib/rate-limit";
import { getRedis } from "@/lib/redis";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAppContext } from "@/server/dashboard";
import { requestIp } from "@/server/visitor";

// Rate limits (Upstash Redis, sliding windows), per user and per IP. Numbers: config/limits.ts.
//
//   const busy = await slowDownFor("generate");   // in a server action (current user)
//   if (busy) return { error: busy };
//
// If Redis can't be reached, requests are allowed (credits still protect the expensive work)
// and the error is logged. Without the Upstash settings (local development), an in-memory
// counter stands in.

export type RateBlock = { message: string; retryAfterSeconds: number } | null;

type Check = { key: string; limit: number; windowSeconds: number };

const memory = createMemoryLimiter();
const limiters = new Map<string, Ratelimit>();
let warned = false;

/** One Ratelimit per limit and window. They share the "rl" prefix, so a plan change keeps the count. */
function upstash(check: Check) {
  const redis = getRedis();
  if (!redis) return null;
  const id = `${check.limit}/${check.windowSeconds}`;
  let limiter = limiters.get(id);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(check.limit, `${check.windowSeconds} s`),
      prefix: "rl",
      // Don't keep people waiting on a slow Redis: allow after 2 s (reason "timeout").
      timeout: 2000,
    });
    limiters.set(id, limiter);
  }
  return limiter;
}

async function hit(check: Check): Promise<LimitVerdict> {
  const limiter = upstash(check);
  if (!limiter) {
    if (!warned) {
      console.warn("Upstash Redis isn't set up: rate limits are counted in this server's memory.");
      warned = true;
    }
    return memory.hit(check.key, check.limit, check.windowSeconds);
  }
  try {
    const result = await limiter.limit(check.key);
    if (result.success) return { ok: true };
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
    };
  } catch (error) {
    console.error("Rate limit check failed, request allowed:", error);
    return { ok: true };
  }
}

/** Counts one request on every check; blocked if any is over (wait = the longest). */
async function check(
  checks: Check[],
  action: RateAction | "signIn" | "contact",
): Promise<RateBlock> {
  const verdicts = await Promise.all(checks.map(hit));
  const waits = verdicts.flatMap((verdict) => (verdict.ok ? [] : [verdict.retryAfterSeconds]));
  if (waits.length === 0) return null;
  const retryAfterSeconds = Math.max(...waits);
  console.warn(`Rate limit hit: ${action} (${checks.map((c) => c.key.split(":")[1]).join(", ")})`);
  return { message: slowDownMessage(action, retryAfterSeconds), retryAfterSeconds };
}

/** Short, one-way key part (raw IPs and emails are not kept in Redis). */
const keyPart = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 32);

/**
 * The workspace's limit tier: its live plan, else "starter" once it has had credits that
 * weren't free-trial credits, else "trial".
 */
export async function limitTier(workspaceId: string): Promise<LimitTier> {
  const db = createSupabaseAdminClient();
  const [subscription, trialOnly] = await Promise.all([
    db
      .from("subscriptions")
      .select("plan_id")
      .eq("workspace_id", workspaceId)
      .in("status", ["trialing", "active", "past_due"])
      .maybeSingle(),
    db.rpc("has_trial_only", { p_workspace_id: workspaceId }),
  ]);
  const plan = subscription.data?.plan_id;
  if (isPlanId(plan)) return plan;
  return trialOnly.data === false ? "starter" : "trial";
}

/** Per user (limit by the workspace's plan) and per IP. null = go ahead. */
export async function slowDown(
  action: RateAction,
  who: { userId: string; workspaceId: string },
): Promise<RateBlock> {
  const rule = rateLimits[action];
  const [tier, ip] = await Promise.all([limitTier(who.workspaceId), requestIp()]);
  const checks: Check[] = [
    {
      key: `${action}:user:${who.userId}`,
      limit: rule.perUser[tier],
      windowSeconds: rule.windowSeconds,
    },
  ];
  if (ip) {
    checks.push({
      key: `${action}:ip:${keyPart(ip)}`,
      limit: rule.perIp,
      windowSeconds: rule.windowSeconds,
    });
  }
  return check(checks, action);
}

/** slowDown() for the signed-in user in their current workspace: the message, or null. */
export async function slowDownFor(action: RateAction): Promise<string | null> {
  const { user, workspace } = await getAppContext();
  const block = await slowDown(action, { userId: user.id, workspaceId: workspace.id });
  return block?.message ?? null;
}

/** "Send code" on the sign-in form: per IP and per email address. null = go ahead. */
export async function signInSlowDown(email: string): Promise<RateBlock> {
  const ip = await requestIp();
  const { windowSeconds } = signInLimits;
  const checks: Check[] = [
    {
      key: `signin:email:${keyPart(normalizeEmail(email))}`,
      limit: signInLimits.perEmail,
      windowSeconds,
    },
  ];
  if (ip)
    checks.push({ key: `signin:ip:${keyPart(ip)}`, limit: signInLimits.perIp, windowSeconds });
  return check(checks, "signIn");
}

/** The public contact form: per IP and per sender address. null = go ahead. */
export async function contactSlowDown(email: string): Promise<RateBlock> {
  const ip = await requestIp();
  const { windowSeconds } = contactLimits;
  const checks: Check[] = [
    {
      key: `contact:email:${keyPart(normalizeEmail(email))}`,
      limit: contactLimits.perEmail,
      windowSeconds,
    },
  ];
  if (ip)
    checks.push({ key: `contact:ip:${keyPart(ip)}`, limit: contactLimits.perIp, windowSeconds });
  return check(checks, "contact");
}
