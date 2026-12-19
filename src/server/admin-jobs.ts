import "server-only";

import { z } from "zod";
import { adminConfig } from "@config/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/types";
import { AdminError } from "@/server/admin";
import { CreditError } from "@/server/credits";
import { failJob, syncJob } from "@/server/jobs";
import { advanceAfterJob, OrchestratorError, retryVariant } from "@/server/orchestrator";

// /admin/jobs: every AI job with filters (failed, stuck, …), one job's input / output, and the
// admin's fixes. Jobs still end only through finish_job (syncJob / failJob) and credits only
// through Postgres functions. Call only after requireAdmin().

const db = () => createSupabaseAdminClient();

type JobKind = Database["public"]["Enums"]["job_kind"];

export const jobFilters = {
  all: "All",
  failed: "Failed",
  stuck: "Stuck",
  running: "Running",
  succeeded: "Done",
} as const;

export type JobFilter = keyof typeof jobFilters;

export const isJobFilter = (value: unknown): value is JobFilter =>
  typeof value === "string" && value in jobFilters;

export type JobQuery = {
  filter: JobFilter;
  kind?: JobKind | null;
  modelId?: string | null;
  workspaceId?: string | null;
  page: number;
};

const LIST_COLUMNS =
  "id, kind, status, step, waiting, error, credits_reserved, cost_usd, cost_estimate_usd, created_at, finished_at, workspace_id, ad_variant_id, workspaces(name), models(slug, name)";

/** One page of jobs, newest first. `now` decides what "stuck" means. */
export async function listJobs(query: JobQuery, now: Date) {
  const size = adminConfig.pageSize;
  const from = query.page * size;
  let request = db()
    .from("jobs")
    .select(LIST_COLUMNS)
    .order("created_at", { ascending: false })
    .range(from, from + size);
  if (query.filter === "failed") request = request.eq("status", "failed");
  if (query.filter === "succeeded") request = request.eq("status", "succeeded");
  if (query.filter === "running") request = request.in("status", ["queued", "running"]);
  if (query.filter === "stuck") {
    const before = new Date(now.getTime() - adminConfig.stuckAfterMinutes * 60_000);
    request = request
      .in("status", ["queued", "running"])
      .eq("waiting", false)
      .lt("created_at", before.toISOString());
  }
  if (query.kind) request = request.eq("kind", query.kind);
  if (query.modelId && z.uuid().safeParse(query.modelId).success)
    request = request.eq("model_id", query.modelId);
  if (query.workspaceId && z.uuid().safeParse(query.workspaceId).success)
    request = request.eq("workspace_id", query.workspaceId);
  const { data, error } = await request;
  if (error) throw new Error(`Couldn't list jobs: ${error.message}`);
  return { rows: data.slice(0, size), hasMore: data.length > size };
}

/** Models that have jobs, for the filter menu. */
export async function jobModels() {
  const { data } = await db().from("models").select("id, name, type").order("type").order("name");
  return data ?? [];
}

/** Everything about one job: input, output, error, its credit rows. */
export async function getJob(jobId: string) {
  if (!z.uuid().safeParse(jobId).success) return null;
  const [job, ledger] = await Promise.all([
    db()
      .from("jobs")
      .select(
        "id, kind, status, step, waiting, input, output, error, provider, provider_request_id, credits_reserved, cost_usd, cost_estimate_usd, created_at, started_at, finished_at, workspace_id, ad_project_id, ad_variant_id, workspaces(name), models(slug, name, endpoint_id)",
      )
      .eq("id", jobId)
      .maybeSingle(),
    db()
      .from("credit_ledger")
      .select("id, type, amount, note, created_at")
      .eq("job_id", jobId)
      .order("created_at"),
  ]);
  if (!job.data) return null;
  return { job: job.data, ledger: ledger.data ?? [] };
}

export type AdminJob = NonNullable<Awaited<ReturnType<typeof getJob>>>;

async function loadJob(jobId: string) {
  const { data } = await db()
    .from("jobs")
    .select("id, status, workspace_id, ad_variant_id, ad_project_id")
    .eq("id", jobId)
    .maybeSingle();
  if (!data) throw new AdminError("This job doesn't exist.");
  return data;
}

const unfinished = (status: string) => status === "queued" || status === "running";

/** Asks the provider again (a lost webhook) and moves its ad forward. */
export async function recheckJob(jobId: string) {
  const job = await loadJob(jobId);
  if (!unfinished(job.status)) throw new AdminError("This job has already ended.");
  const result = await syncJob(jobId);
  await advanceAfterJob(jobId);
  return { job, result: result.result };
}

/** Stops an unfinished job: "failed", its credits come back, its ad shows "Needs retry". */
export async function stopJob(jobId: string) {
  const job = await loadJob(jobId);
  if (!unfinished(job.status)) throw new AdminError("This job has already ended.");
  await failJob(jobId, "Stopped by an admin.");
  await advanceAfterJob(jobId);
  return { job };
}

/**
 * Retries a failed job's ad (the same as the customer's Retry button: the failed parts are made
 * again and their credits held again). Studio jobs can't be retried here.
 */
export async function retryJob(jobId: string) {
  const job = await loadJob(jobId);
  if (job.status !== "failed") throw new AdminError("Only failed jobs can be retried.");
  if (!job.ad_variant_id) {
    throw new AdminError(
      "This is an image-studio job: its credits came back, and the customer can make it again.",
    );
  }
  try {
    const result = await retryVariant(job.workspace_id, job.ad_variant_id);
    return { job, retried: result.retried };
  } catch (error) {
    if (error instanceof OrchestratorError || error instanceof CreditError) {
      throw new AdminError(error.message);
    }
    throw error;
  }
}

const refundMessages: Record<string, string> = {
  NOTE_REQUIRED: "Say why the credits are given back.",
  JOB_NOT_FOUND: "This job doesn't exist.",
  NOTHING_TO_REFUND: "This job held no credits.",
  ALREADY_REFUNDED: "This job's credits were already given back.",
  NOT_FINISHED: "This job is still running: stop it instead (that gives the credits back).",
};

/** Gives back the credits of a finished job (once). Logged by the database with the admin. */
export async function refundJob(jobId: string, actorId: string, note: string) {
  const { data, error } = await db()
    .rpc("admin_refund_job", { p_job_id: jobId, p_actor_id: actorId, p_note: note })
    .single();
  if (error) {
    const code = Object.keys(refundMessages).find((key) => error.message.includes(key));
    if (code) throw new AdminError(refundMessages[code]!);
    throw new Error(`Couldn't refund the job: ${error.message}`);
  }
  return { refunded: data.refunded, balance: data.balance };
}
