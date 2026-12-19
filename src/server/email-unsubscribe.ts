import "server-only";

import { timingSafeEqual } from "node:crypto";
import { isEmailCategoryId, type EmailCategoryId } from "@config/emails";
import { emailUrl } from "@/emails/links";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { TablesInsert } from "@/lib/supabase/types";
import { keyedHash } from "@/server/visitor";

// One-click unsubscribe for the emails people can switch off. The link carries the person and
// the kind of email, signed (keyed hash with WEBHOOK_SECRET), so nobody can switch off someone
// else's emails, and it works without signing in.
//   - In the footer: /email/unsubscribe?token=… (a page with a button, so link scanners in
//     email apps can't unsubscribe people by opening it).
//   - In the List-Unsubscribe header: POST /api/email/unsubscribe?token=… (RFC 8058 one-click,
//     the "Unsubscribe" button email apps show).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const signature = (userId: string, category: EmailCategoryId) =>
  keyedHash("unsubscribe", `${userId}.${category}`).slice(0, 32);

export function unsubscribeToken(userId: string, category: EmailCategoryId): string {
  return `${userId}.${category}.${signature(userId, category)}`;
}

/** The person and kind of email of a token, or null when it isn't one of ours. */
export function readUnsubscribeToken(
  token: string | null | undefined,
): { userId: string; category: EmailCategoryId } | null {
  const [userId, category, given, ...rest] = (token ?? "").split(".");
  if (rest.length || !userId || !category || !given) return null;
  if (!UUID.test(userId) || !isEmailCategoryId(category)) return null;
  const expected = Buffer.from(signature(userId, category));
  const actual = Buffer.from(given);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  return { userId, category };
}

export function unsubscribeLinks(userId: string, category: EmailCategoryId) {
  const token = encodeURIComponent(unsubscribeToken(userId, category));
  return {
    page: emailUrl(`/email/unsubscribe?token=${token}`),
    oneClick: emailUrl(`/api/email/unsubscribe?token=${token}`),
  };
}

/** Switches one kind of email off for a person (admin client: they may not be signed in). */
export async function unsubscribe(userId: string, category: EmailCategoryId): Promise<boolean> {
  const change: TablesInsert<"email_preferences"> = { user_id: userId };
  change[category] = false;
  const { error } = await createSupabaseAdminClient()
    .from("email_preferences")
    .upsert(change, { onConflict: "user_id" });
  if (error) {
    console.error("Unsubscribe failed:", error.message);
    return false;
  }
  return true;
}
