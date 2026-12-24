import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/supabase/types";
import { e2e } from "./env";

// The test's view of the LOCAL database (service role): balances, jobs, render tasks.
let client: ReturnType<typeof createClient<Database>> | null = null;
export const db = () =>
  (client ??= createClient<Database>(e2e.supabaseUrl, e2e.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  }));

/** Waits until `check` returns something truthy (checks every second). */
export async function waitFor<T>(
  what: string,
  check: () => Promise<T | null | undefined | false>,
  timeoutMs = 120_000,
) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const value = await check();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Timed out waiting for ${what}`);
}

export async function balanceOf(workspaceId: string) {
  const { data, error } = await db().rpc("get_balance", { p_workspace_id: workspaceId });
  if (error) throw new Error(error.message);
  return data;
}

export async function workspaceOf(email: string) {
  const { data: profile } = await db().from("profiles").select("id").eq("email", email).single();
  if (!profile) throw new Error("No profile for the test user.");
  const { data: member } = await db()
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", profile.id)
    .single();
  if (!member) throw new Error("The test user has no workspace.");
  return member.workspace_id;
}

export async function jobsOf(projectId: string) {
  const { data, error } = await db()
    .from("jobs")
    .select("id, step, status, provider, credits_reserved, provider_request_id")
    .eq("ad_project_id", projectId);
  if (error) throw new Error(error.message);
  return data;
}

/** Credit rows of one job (reserve, spend, refund). */
export async function ledgerOfJobs(jobIds: string[]) {
  const { data, error } = await db()
    .from("credit_ledger")
    .select("job_id, type, amount")
    .in("job_id", jobIds);
  if (error) throw new Error(error.message);
  return data;
}
