"use server";

import { headers } from "next/headers";
import { refresh } from "next/cache";
import { z } from "zod";
import { changelog } from "@config/changelog";
import type { FeedbackInput } from "@/lib/beta";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { track } from "@/server/analytics";
import { getAppContext } from "@/server/dashboard";
import { sendFeedback, type FeedbackResult } from "@/server/feedback";
import { redeemInviteCode } from "@/server/invites";
import { slowDownFor } from "@/server/rate-limit";

// Beta actions of the signed-in app: "Send feedback" (account menu), closing "What's new" and
// "Redeem an invite code" (Billing). They return { ok } / { error } for a toast.

export async function sendFeedbackAction(input: FeedbackInput): Promise<FeedbackResult> {
  const userAgent = (await headers()).get("user-agent");
  return sendFeedback(input, userAgent);
}

/** Remembers the newest "What's new" entry the person has seen (their own profile row). */
export async function markWhatsNewSeen(entryId: string): Promise<{ ok: true } | { error: string }> {
  if (!changelog.some((entry) => entry.id === entryId)) return { error: "Unknown entry." };
  const { user } = await getAppContext();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({ whats_new_seen: entryId })
    .eq("id", user.id);
  if (error) return { error: "Couldn't save that. It may show again next time." };
  return { ok: true };
}

const codeSchema = z.string().trim().min(1, "Type your invite code.").max(40);

/** "Redeem" on the Billing page: adds the code's bonus credits to the current workspace. */
export async function redeemInviteAction(
  code: string,
): Promise<{ ok: string } | { error: string }> {
  const parsed = codeSchema.safeParse(code);
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Type your invite code." };
  const busy = await slowDownFor("redeem");
  if (busy) return { error: busy };
  const { user, workspace } = await getAppContext();
  const result = await redeemInviteCode({
    workspaceId: workspace.id,
    userId: user.id,
    code: parsed.data,
  });
  if ("error" in result) return result;
  await track({
    event: "invite_redeemed",
    userId: user.id,
    properties: { credits: result.credits, at: "billing" },
  });
  refresh();
  return { ok: `${result.credits.toLocaleString("en-IN")} bonus credits added.` };
}
