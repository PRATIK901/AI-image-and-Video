"use server";

import { z } from "zod";
import { suspendReasons } from "@config/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AccountDeletionError, deleteAccount } from "@/server/account-deletion";
import { adminProblem, isAdminEmail, requireAdmin, type AdminResult } from "@/server/admin";
import { logAdminAction } from "@/server/admin-audit";
import { suspendUser, unsuspendUser } from "@/server/admin-users";

// /admin/users: suspend and unsuspend people, delete an account on request. Credits, plans and payments use the billing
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

const deleteSchema = z.object({ userId: z.uuid(), confirmEmail: z.string().trim().max(320) });

/**
 * Deletes a person's account when they asked by email (same as their own "Delete account").
 * The admin types the person's email to confirm. Logged by delete_account() with the admin
 * as actor (no email or name kept: the person is being erased).
 */
export async function adminDeleteAccount(
  input: z.input<typeof deleteSchema>,
): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { error: "Pick a person." };
  const { userId, confirmEmail } = parsed.data;
  if (userId === admin.id) return { error: "Delete your own account from Settings instead." };
  const { data: person } = await createSupabaseAdminClient()
    .from("profiles")
    .select("email")
    .eq("id", userId)
    .maybeSingle();
  if (!person) return { error: "This person doesn't exist any more." };
  if (isAdminEmail(person.email)) {
    return { error: "Admins can't be deleted. Take them out of ADMIN_EMAILS first." };
  }
  if (confirmEmail.toLowerCase() !== (person.email ?? "").trim().toLowerCase()) {
    return { error: "Type this person's email exactly to confirm." };
  }
  try {
    const { workspacesDeleted, workspacesClosed } = await deleteAccount(userId, {
      actorId: admin.id,
    });
    const closed = workspacesClosed > 0 ? `, ${workspacesClosed} closed (payments kept)` : "";
    return { ok: `Account deleted: ${workspacesDeleted} workspace(s) deleted${closed}.` };
  } catch (error) {
    if (error instanceof AccountDeletionError) return { error: error.message };
    return adminProblem(error, "delete the account");
  }
}
