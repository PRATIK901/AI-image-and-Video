"use server";

import { z } from "zod";
import { inviteCodeSchema } from "@/lib/beta";
import { adminProblem, requireAdmin, type AdminResult } from "@/server/admin";
import { logAdminAction } from "@/server/admin-audit";
import { createInviteCode, InviteCodeTakenError, setInviteCodeActive } from "@/server/invites";

// /admin/invites: make beta invite codes and turn them on / off. Admin only, logged. The
// credits are added later, when someone redeems a code (redeem_invite_code()).

export async function adminCreateInviteCode(
  input: z.input<typeof inviteCodeSchema>,
): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = inviteCodeSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  try {
    const id = await createInviteCode({ ...parsed.data, actorId: admin.id });
    await logAdminAction({
      actorId: admin.id,
      action: "admin.invite_created",
      target: { table: "invite_codes", id },
      details: {
        code: parsed.data.code,
        credits: parsed.data.credits,
        maxUses: parsed.data.maxUses,
        expiresOn: parsed.data.expiresOn,
      },
    });
    return { ok: `Invite code ${parsed.data.code} is ready.` };
  } catch (error) {
    if (error instanceof InviteCodeTakenError) return { error: error.message };
    return adminProblem(error, "create invite code");
  }
}

const activeSchema = z.object({ id: z.uuid(), active: z.boolean() });

export async function adminSetInviteCodeActive(
  input: z.input<typeof activeSchema>,
): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = activeSchema.safeParse(input);
  if (!parsed.success) return { error: "Pick an invite code." };
  try {
    const code = await setInviteCodeActive(parsed.data.id, parsed.data.active);
    if (!code) return { error: "This invite code doesn't exist any more." };
    await logAdminAction({
      actorId: admin.id,
      action: "admin.invite_updated",
      target: { table: "invite_codes", id: parsed.data.id },
      details: { code: code.code, active: parsed.data.active },
    });
    return { ok: parsed.data.active ? `${code.code} works again.` : `${code.code} is turned off.` };
  } catch (error) {
    return adminProblem(error, "update invite code");
  }
}
