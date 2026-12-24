import "server-only";

import { deleteWorkspaceFiles } from "@/lib/r2";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// Deleting an account ("Delete account" in Settings, or an admin for a request by email):
//   1. delete_account() (Postgres, one transaction): refuses while something is being made or
//      when other members would lose their workspace; deletes each workspace only this person
//      uses, or closes it when it has payments (kept by law).
//   2. The R2 folder of each of those workspaces (workspaces/<id>/…).
//   3. The sign-in (Supabase Admin API): the profile and everything tied to the person go with
//      it (memberships, declarations, email settings, favourites).
// Every step can run again: if 2 or 3 fails, calling deleteAccount() again finishes the job.

const db = () => createSupabaseAdminClient();

export type AccountDeletionCode = "BUSY" | "OTHER_MEMBERS" | "UNKNOWN";

export class AccountDeletionError extends Error {
  constructor(
    readonly code: AccountDeletionCode,
    message: string,
  ) {
    super(message);
    this.name = "AccountDeletionError";
  }
}

const known: AccountDeletionCode[] = ["BUSY", "OTHER_MEMBERS"];

/** Does this person's account have payment records we must keep (shown before deleting)? */
export async function hasPaymentRecords(userId: string): Promise<boolean> {
  const { data: memberships } = await db()
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", userId);
  const ids = (memberships ?? []).map((row) => row.workspace_id);
  if (ids.length === 0) return false;
  const { count } = await db()
    .from("payments")
    .select("id", { count: "exact", head: true })
    .in("workspace_id", ids);
  return (count ?? 0) > 0;
}

/**
 * Deletes the account of `userId`. `actorId` = the admin who did it (null = the person
 * themselves). Throws AccountDeletionError for the reasons people can fix.
 */
export async function deleteAccount(
  userId: string,
  options: { actorId?: string | null } = {},
): Promise<{ workspacesDeleted: number; workspacesClosed: number }> {
  const { data, error } = await db().rpc("delete_account", {
    p_user_id: userId,
    p_actor: options.actorId ?? undefined,
  });
  if (error) {
    const code = known.find((item) => item === error.message);
    if (code) throw new AccountDeletionError(code, error.details || code);
    throw new Error(`Couldn't delete the account: ${error.message}`);
  }
  const workspaces = data ?? [];

  // The rows are gone; now the files. A folder that can't be deleted now is only logged: it is
  // no longer linked from anywhere (Sentry shows it, an admin can delete it in R2).
  for (const { workspace_id: workspaceId } of workspaces) {
    try {
      await deleteWorkspaceFiles(workspaceId);
    } catch (cause) {
      console.error(`Account ${userId}: couldn't delete the files of ${workspaceId}`, cause);
    }
  }

  const { error: authError } = await db().auth.admin.deleteUser(userId);
  // already gone (a second try) is fine
  if (authError && authError.status !== 404) {
    throw new Error(`Couldn't delete the sign-in: ${authError.message}`);
  }
  return {
    workspacesDeleted: workspaces.filter((row) => !row.closed).length,
    workspacesClosed: workspaces.filter((row) => row.closed).length,
  };
}
