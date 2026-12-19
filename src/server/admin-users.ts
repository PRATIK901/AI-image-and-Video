import "server-only";

import { z } from "zod";
import { filterValue, likePattern } from "@/lib/ad-library";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AdminError, isAdminEmail } from "@/server/admin";
import { getWorkspaceBilling } from "@/server/admin-billing";

// /admin/users: find people and workspaces, see one person or one workspace (balance, plan,
// full credit history), suspend / unsuspend. Call only after requireAdmin().

const db = () => createSupabaseAdminClient();

const PERSON_COLUMNS =
  "id, email, full_name, created_at, onboarded_at, suspended_at, suspended_reason, workspace_members(role, workspaces(id, name))";

/** People by id, email or name (at most 25, newest first). */
export async function searchPeople(text: string) {
  const q = text.trim().slice(0, 120);
  if (!q) return [];
  let query = db().from("profiles").select(PERSON_COLUMNS);
  if (z.uuid().safeParse(q).success) query = query.eq("id", q);
  else {
    const pattern = filterValue(likePattern(q));
    query = query.or(`email.ilike.${pattern},full_name.ilike.${pattern}`);
  }
  const { data, error } = await query.order("created_at", { ascending: false }).limit(25);
  if (error) throw new Error(`Couldn't search people: ${error.message}`);
  return data;
}

/** The newest people (the list before anything is searched). */
export async function newestPeople(limit = 25) {
  const { data, error } = await db()
    .from("profiles")
    .select(PERSON_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Couldn't list people: ${error.message}`);
  return data;
}

/** One person: profile, workspaces (with balances) and their last sign-in. */
export async function getPerson(userId: string) {
  if (!z.uuid().safeParse(userId).success) return null;
  const { data: person } = await db()
    .from("profiles")
    .select(PERSON_COLUMNS)
    .eq("id", userId)
    .maybeSingle();
  if (!person) return null;
  const [auth, balances] = await Promise.all([
    db().auth.admin.getUserById(userId),
    Promise.all(
      person.workspace_members.map(async (member) => {
        const id = member.workspaces?.id;
        if (!id) return 0;
        const { data } = await db().rpc("get_balance", { p_workspace_id: id });
        return data ?? 0;
      }),
    ),
  ]);
  return {
    person,
    isAdmin: isAdminEmail(person.email),
    lastSignInAt: auth.data.user?.last_sign_in_at ?? null,
    provider: auth.data.user?.app_metadata.provider ?? null,
    workspaces: person.workspace_members.flatMap((member, index) =>
      member.workspaces
        ? [{ ...member.workspaces, role: member.role, balance: balances[index] ?? 0 }]
        : [],
    ),
  };
}

/** One workspace: billing (balance, plan, payments), members and a page of its credit rows. */
export async function getWorkspaceDetail(workspaceId: string, page: number, pageSize: number) {
  const billing = await getWorkspaceBilling(workspaceId);
  if (!billing) return null;
  const from = page * pageSize;
  const [ledger, members, jobs] = await Promise.all([
    db()
      .from("credit_ledger")
      .select("id, amount, type, note, created_at, expires_at, job_id, actor:profiles(email)")
      .eq("workspace_id", workspaceId)
      .neq("amount", 0)
      .order("created_at", { ascending: false })
      .range(from, from + pageSize),
    db()
      .from("workspace_members")
      .select("role, profiles(id, email, full_name, suspended_at)")
      .eq("workspace_id", workspaceId)
      .order("created_at"),
    db()
      .from("jobs")
      .select("status", { count: "exact", head: true })
      .eq("workspace_id", workspaceId),
  ]);
  if (ledger.error) throw new Error(`Couldn't read the credit history: ${ledger.error.message}`);
  return {
    ...billing,
    members: (members.data ?? []).flatMap((member) =>
      member.profiles ? [{ ...member.profiles, role: member.role }] : [],
    ),
    jobCount: jobs.count ?? 0,
    history: ledger.data.slice(0, pageSize),
    hasMore: ledger.data.length > pageSize,
  };
}

/** About 100 years: Supabase's way of "until we lift it". */
const BAN_FOR = "876000h";

/**
 * Suspends a person: Supabase blocks their sign-in (and new tokens), and every page / action
 * that needs an account sends them to the "account suspended" page. Admins can't be suspended.
 */
export async function suspendUser(userId: string, reason: string) {
  const { data: person } = await db()
    .from("profiles")
    .select("id, email, suspended_at")
    .eq("id", userId)
    .maybeSingle();
  if (!person) throw new AdminError("This person doesn't exist.");
  if (isAdminEmail(person.email)) {
    throw new AdminError("Admins can't be suspended. Take them out of ADMIN_EMAILS first.");
  }
  if (person.suspended_at) throw new AdminError("This person is already suspended.");

  const banned = await db().auth.admin.updateUserById(userId, { ban_duration: BAN_FOR });
  if (banned.error) throw new Error(`Couldn't block the sign-in: ${banned.error.message}`);
  const { error } = await db()
    .from("profiles")
    .update({ suspended_at: new Date().toISOString(), suspended_reason: reason })
    .eq("id", userId);
  if (error) throw new Error(`Couldn't save the suspension: ${error.message}`);
  return { email: person.email };
}

/** Lifts a suspension: they can sign in and use their workspaces again. */
export async function unsuspendUser(userId: string) {
  const { data: person } = await db()
    .from("profiles")
    .select("id, email, suspended_at")
    .eq("id", userId)
    .maybeSingle();
  if (!person) throw new AdminError("This person doesn't exist.");
  if (!person.suspended_at) throw new AdminError("This person isn't suspended.");

  const lifted = await db().auth.admin.updateUserById(userId, { ban_duration: "none" });
  if (lifted.error) throw new Error(`Couldn't unblock the sign-in: ${lifted.error.message}`);
  const { error } = await db()
    .from("profiles")
    .update({ suspended_at: null, suspended_reason: null })
    .eq("id", userId);
  if (error) throw new Error(`Couldn't lift the suspension: ${error.message}`);
  return { email: person.email };
}
