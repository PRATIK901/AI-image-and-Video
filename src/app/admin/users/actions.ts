"use server";

import { z } from "zod";
import { suspendReasons } from "@config/admin";
import { adminProblem, requireAdmin, type AdminResult } from "@/server/admin";
import { logAdminAction } from "@/server/admin-audit";
import { suspendUser, unsuspendUser } from "@/server/admin-users";

// /admin/users: suspend and unsuspend people. Credits, plans and payments use the billing
// actions (src/app/admin/billing/actions.ts). Admin only: every action checks requireAdmin()
// first (anyone can call a server action directly) and writes the audit log.

const suspendSchema = z.object({
  userId: z.uuid(),
  reason: z.enum(suspendReasons),
  note: z.string().trim().max(300).optional(),
});

export async function adminSuspendUser(input: z.input<typeof suspendSchema>): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = suspendSchema.safeParse(input);
  if (!parsed.success) return { error: "Pick a reason." };
  const { userId, reason, note } = parsed.data;
  if (userId === admin.id) return { error: "You can't suspend yourself." };
  try {
    const { email } = await suspendUser(userId, reason);
    await logAdminAction({
      actorId: admin.id,
      action: "admin.user_suspended",
      target: { table: "profiles", id: userId },
      details: { email, reason, note: note || null },
    });
    return { ok: `${email ?? "This person"} is suspended: they can't sign in or use the app.` };
  } catch (error) {
    return adminProblem(error, "suspend");
  }
}

export async function adminUnsuspendUser(userId: string): Promise<AdminResult> {
  const admin = await requireAdmin();
  if (!z.uuid().safeParse(userId).success) return { error: "Pick a person." };
  try {
    const { email } = await unsuspendUser(userId);
    await logAdminAction({
      actorId: admin.id,
      action: "admin.user_unsuspended",
      target: { table: "profiles", id: userId },
      details: { email },
    });
    return { ok: `${email ?? "This person"} can use the app again.` };
  } catch (error) {
    return adminProblem(error, "unsuspend");
  }
}
