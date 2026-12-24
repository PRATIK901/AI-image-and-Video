import "server-only";

import { after } from "next/server";
import { PostHog } from "posthog-node";
import type { AnalyticsEvent, AnalyticsEvents } from "@config/analytics";
import { publicEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// Product events sent from the server (signup, ad_ready, payment_completed, …; the list and
// their properties: config/analytics.ts). Server-side, so ad blockers don't lose them and
// webhooks can send them too. Rules:
//  - only for people whose answer to the cookie banner is "granted" (profiles.analytics_consent);
//  - the PostHog person is our user id, never the email;
//  - `once`: an event with the same key is sent only once (analytics_once), for code that runs
//    several times (webhooks, crons);
//  - sent after the response (after()), never throws, never slows a click down.
// Off while NEXT_PUBLIC_POSTHOG_KEY is empty.

let client: PostHog | null = null;

function posthog(): PostHog | null {
  const key = publicEnv.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return null;
  // serverless: send each event right away instead of batching (PostHog's Next.js guide)
  client ??= new PostHog(key, {
    host: publicEnv.NEXT_PUBLIC_POSTHOG_HOST,
    flushAt: 1,
    flushInterval: 0,
  });
  return client;
}

const db = () => createSupabaseAdminClient();

export type TrackInput<E extends AnalyticsEvent> = {
  event: E;
  /** The person (our user id). */
  userId: string;
  properties: AnalyticsEvents[E];
  /** Send at most once for this key, e.g. `ad_ready:<ad id>`. */
  once?: string;
};

/** Did this person allow analytics in the cookie banner? */
async function allowed(userId: string): Promise<boolean> {
  const { data, error } = await db()
    .from("profiles")
    .select("analytics_consent")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(`Couldn't read the analytics choice: ${error.message}`);
  return data?.analytics_consent === "granted";
}

/** Claims the `once` key; false when it was claimed before. */
async function firstTime(key: string): Promise<boolean> {
  const { error } = await db()
    .from("analytics_once")
    .insert({ key: key.slice(0, 200) });
  if (!error) return true;
  if (error.code === "23505") return false; // unique: already sent
  throw new Error(`Couldn't save the analytics key: ${error.message}`);
}

/** Sends the event now (or does nothing: no key, no consent, already sent). */
export async function sendEvent<E extends AnalyticsEvent>(input: TrackInput<E>): Promise<void> {
  const sender = posthog();
  if (!sender) return;
  if (!(await allowed(input.userId))) return;
  if (input.once && !(await firstTime(input.once))) return;
  await sender.captureImmediate({
    distinctId: input.userId,
    event: input.event,
    properties: { ...input.properties, source: "server" },
  });
}

/**
 * Schedules one event for after the response. Never throws (problems are logged as warnings,
 * so they don't fill the error tracker). Outside a request (tests, scripts) it is sent at once.
 */
export async function track<E extends AnalyticsEvent>(input: TrackInput<E>): Promise<void> {
  const task = () =>
    sendEvent(input).catch((error: unknown) =>
      console.warn(`Analytics event ${input.event} not sent:`, errorText(error)),
    );
  try {
    after(task);
  } catch {
    await task();
  }
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));
