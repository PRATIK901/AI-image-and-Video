import "server-only";

import { z } from "zod";
import { filterValue, likePattern } from "@/lib/ad-library";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// Data for /admin/billing (admin client: any workspace). Call only after requireAdmin().

const WORKSPACE_COLUMNS =
  "id, name, slug, currency, created_at, workspace_members(role, profiles(email))";

/** Owners' emails of a workspace row from WORKSPACE_COLUMNS. */
export function ownerEmails(row: {
  workspace_members: { role: string; profiles: { email: string | null } | null }[];
}): string[] {
  return row.workspace_members.flatMap((member) =>
    member.role === "owner" && member.profiles?.email ? [member.profiles.email] : [],
  );
}

/** Workspaces by id, owner email, name or address name (at most 20). */
export async function searchWorkspaces(text: string) {
  const db = createSupabaseAdminClient();
  const q = text.trim().slice(0, 120);
  if (!q) return [];
  if (z.uuid().safeParse(q).success) {
    const { data } = await db.from("workspaces").select(WORKSPACE_COLUMNS).eq("id", q);
    return data ?? [];
  }
  if (q.includes("@")) {
    const { data: people } = await db
      .from("profiles")
      .select("id")
      .ilike("email", likePattern(q))
      .limit(20);
    const ids = (people ?? []).map((person) => person.id);
    if (ids.length === 0) return [];
    const { data: members } = await db
      .from("workspace_members")
      .select("workspace_id")
      .in("user_id", ids);
    const workspaceIds = [...new Set((members ?? []).map((member) => member.workspace_id))];
    if (workspaceIds.length === 0) return [];
    const { data } = await db
      .from("workspaces")
      .select(WORKSPACE_COLUMNS)
      .in("id", workspaceIds)
      .limit(20);
    return data ?? [];
  }
  const pattern = filterValue(likePattern(q));
  const { data } = await db
    .from("workspaces")
    .select(WORKSPACE_COLUMNS)
    .or(`name.ilike.${pattern},slug.ilike.${pattern}`)
    .order("created_at", { ascending: false })
    .limit(20);
  return data ?? [];
}

/** One workspace's billing: balance, live plan, latest credit rows and payments. */
export async function getWorkspaceBilling(workspaceId: string) {
  if (!z.uuid().safeParse(workspaceId).success) return null;
  const db = createSupabaseAdminClient();
  const [workspace, balance, subscription, ledger, payments] = await Promise.all([
    db.from("workspaces").select(WORKSPACE_COLUMNS).eq("id", workspaceId).maybeSingle(),
    db.rpc("get_balance", { p_workspace_id: workspaceId }),
    db
      .from("subscriptions")
      .select("plan_id, status, current_period_end, cancel_at_period_end")
      .eq("workspace_id", workspaceId)
      .in("status", ["trialing", "active", "past_due"])
      .maybeSingle(),
    db
      .from("credit_ledger")
      .select("id, amount, type, note, created_at, expires_at")
      .eq("workspace_id", workspaceId)
      .neq("amount", 0)
      .order("created_at", { ascending: false })
      .limit(15),
    db
      .from("payments")
      .select("id, provider_payment_id, amount_minor, currency, credits, description, paid_at")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  if (!workspace.data) return null;
  return {
    workspace: workspace.data,
    owners: ownerEmails(workspace.data),
    balance: balance.data ?? 0,
    subscription: subscription.data,
    ledger: ledger.data ?? [],
    payments: payments.data ?? [],
  };
}

export type WorkspaceBilling = NonNullable<Awaited<ReturnType<typeof getWorkspaceBilling>>>;
