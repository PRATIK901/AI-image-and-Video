"use server";

import { emailPreferencesContent } from "@config/emails";
import { readUnsubscribeToken, unsubscribe } from "@/server/email-unsubscribe";

/** The "Unsubscribe" button of /email/unsubscribe (works without signing in). */
export async function confirmUnsubscribe(token: string): Promise<{ ok: boolean; message: string }> {
  const target = readUnsubscribeToken(token);
  if (!target) return { ok: false, message: emailPreferencesContent.unsubscribe.invalid };
  const done = await unsubscribe(target.userId, target.category);
  return done
    ? { ok: true, message: emailPreferencesContent.unsubscribe.done }
    : { ok: false, message: "That didn't work. Please try again in a moment." };
}
