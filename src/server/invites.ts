import "server-only";

import { adminConfig } from "@config/admin";
import { endOfIndiaDay, inviteErrorMessage, normalizeInviteCode } from "@/lib/beta";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// Beta invite codes: made in /admin/invites, redeemed once per workspace (on the Billing page,
// or by itself at onboarding after an /invite/<code> link). Credits are added only by the
// Postgres function redeem_invite_code() (ledger type "bonus").

const db = () => createSupabaseAdminClient();

export type RedeemResult = { ok: true; credits: number } | { error: string };

/** Adds an invite code's credits to the workspace. Never throws: returns the reason instead. */
export async function redeemInviteCode(input: {
  workspaceId: string;
  userId: string;
  code: string;
}): Promise<RedeemResult> {
  const code = normalizeInviteCode(input.code);
  if (!code) return { error: "That doesn't look like an invite code. Check the spelling." };
  const { data, error } = await db()
    .rpc("redeem_invite_code", {
      p_workspace_id: input.workspaceId,
      p_user_id: input.userId,
      p_code: code,
    })
    .single();
  if (error || !data) {
    const known = error ? inviteErrorMessage(error.message) : null;
    if (!known) console.error("Invite code not redeemed:", error?.message);
    return { error: known ?? "Couldn't add the invite code. Please try again." };
  }
  return { ok: true, credits: data.credits };
}

// ---------- /admin/invites (call only after requireAdmin()) ----------

/** One page of invite codes, newest first. */
export async function listInviteCodes(page: number) {
  const size = adminConfig.pageSize;
  const from = page * size;
  const { data, error } = await db()
    .from("invite_codes")
    .select("id, code, credits, max_uses, uses, expires_at, active, note, created_at")
    .order("created_at", { ascending: false })
    .range(from, from + size);
  if (error) throw new Error(`Couldn't list invite codes: ${error.message}`);
  return { rows: data.slice(0, size), hasMore: data.length > size };
}

export type AdminInviteCode = Awaited<ReturnType<typeof listInviteCodes>>["rows"][number];

export class InviteCodeTakenError extends Error {}

/** Saves a new code. Throws InviteCodeTakenError when the code already exists. */
export async function createInviteCode(input: {
  code: string;
  credits: number;
  maxUses: number;
  expiresOn: string | null;
  note: string | null;
  actorId: string;
}) {
  const { data, error } = await db()
    .from("invite_codes")
    .insert({
      code: input.code,
      credits: input.credits,
      max_uses: input.maxUses,
      expires_at: input.expiresOn ? endOfIndiaDay(input.expiresOn) : null,
      note: input.note,
      created_by: input.actorId,
    })
    .select("id")
    .single();
  if (error?.code === "23505") throw new InviteCodeTakenError("This code already exists.");
  if (error) throw new Error(`Couldn't save the invite code: ${error.message}`);
  return data.id;
}

/** Turns a code on or off (an off code can't be redeemed; earlier credits stay). */
export async function setInviteCodeActive(id: string, active: boolean) {
  const { data, error } = await db()
    .from("invite_codes")
    .update({ active })
    .eq("id", id)
    .select("code")
    .maybeSingle();
  if (error) throw new Error(`Couldn't update the invite code: ${error.message}`);
  return data;
}

/** The invite code this workspace used, or null. */
export async function getRedeemedInvite(workspaceId: string) {
  const { data } = await db()
    .from("invite_redemptions")
    .select("created_at, invite_codes(code, credits)")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  return data?.invite_codes ? { ...data.invite_codes, redeemedAt: data.created_at } : null;
}
