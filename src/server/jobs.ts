import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { modelCostUsd } from "@/lib/ad-plan";
import { publicEnv, serverEnv } from "@/lib/env";
import { getProvider, type JobProviderName, type ResultFile } from "@/lib/providers";
import type { FalWebhookEvent } from "@/lib/providers/fal";
import { OUTPUT_BLOCKED_ERROR } from "@/lib/moderation";
import { deleteObject, uploadBuffer, uploadFromUrl } from "@/lib/r2";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database, Json } from "@/lib/supabase/types";
import { storageKeys } from "@/lib/uploads";
import { reserveCredits } from "@/server/credits";
import { checkModeration } from "@/server/moderation";
import { notifyLowCredits } from "@/server/notifications";
import { checkJobOutputs } from "@/server/output-safety";

// The job system: one AI request at a provider (an avatar clip, a voice-over, B-roll, …).
//
//   createJob()        moderation → job row → reserve credits → submit with a webhook URL
//                      (= prepareJob() + submitJob(); the ad orchestrator calls them apart, so
//                      a presenter clip can hold its credits while it waits for its voice-over)
//   handleFalWebhook() fal says a job ended → copy outputs to R2 → finish (commit or refund)
//   syncJob()          ask the provider directly (Prodia has no webhooks; stuck fal jobs)
//   syncStuckJobs()    the 5-minute cron: syncJob() for every job that needs it
//
// Finishing goes through the Postgres function finish_job, which changes the status AND the
// credits in one transaction, exactly once — so a webhook delivered twice, or a webhook and
// the cron at the same moment, can never charge or refund twice.

type JobKind = Database["public"]["Enums"]["job_kind"];
type JobStatus = Database["public"]["Enums"]["job_status"];

const STUCK_AFTER_MS = 15 * 60 * 1000; // fal: a webhook should have come by now
const GIVE_UP_AFTER_MS = 2 * 60 * 60 * 1000; // still running after 2 h → fail and refund

const db = () => createSupabaseAdminClient();

export type JobErrorCode =
  "BLOCKED" | "MODEL_NOT_FOUND" | "MODEL_NOT_USABLE" | "SUBMIT_FAILED" | "STEP_TAKEN";

/** A job that couldn't be created. Credit problems throw a CreditError instead. */
export class JobError extends Error {
  readonly code: JobErrorCode;
  constructor(code: JobErrorCode, message: string) {
    super(message);
    this.name = "JobError";
    this.code = code;
  }
}

// ---------- webhook URL with our own signed token ----------

/** HMAC of the job id with WEBHOOK_SECRET: proves a webhook call is about a job WE created. */
export function jobWebhookToken(jobId: string) {
  return createHmac("sha256", serverEnv.WEBHOOK_SECRET).update(`job:${jobId}`).digest("base64url");
}

export function verifyJobWebhookToken(jobId: string, token: string) {
  const expected = Buffer.from(jobWebhookToken(jobId));
  const given = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** {base}/api/webhooks/{provider}?job={id}&token={signed}. Base = WEBHOOK_BASE_URL or the app URL. */
export function jobWebhookUrl(provider: JobProviderName, jobId: string) {
  const base = (serverEnv.WEBHOOK_BASE_URL ?? publicEnv.NEXT_PUBLIC_APP_URL).replace(/\/+$/, "");
  const query = new URLSearchParams({ job: jobId, token: jobWebhookToken(jobId) });
  return `${base}/api/webhooks/${provider}?${query}`;
}

// ---------- create ----------

export type CreateJobInput = {
  workspaceId: string;
  kind: JobKind;
  /** A row of the models table (its provider and endpoint run the job). */
  modelId: string;
  /** The provider's input for this model (prompt, image URL, audio URL, …). */
  input: Record<string, unknown>;
  /**
   * Credits to hold. Default: the model's `credits` (for a presenter model = the whole ad).
   * The ad orchestrator passes each step's share of the ad's price.
   */
  credits?: number;
  /**
   * How much of the model's unit the job uses (seconds, characters, images…), for our cost
   * estimate (`cost_estimate_usd`, shown in /admin). Default: one block of the model's unit.
   */
  units?: number;
  adVariantId?: string | null;
  /** Ad project + step (e.g. "body:voice"): at most one live job per step. */
  adProjectId?: string;
  step?: string;
};

/**
 * Starts an AI job and returns its id at once (never waits for the result). Throws a JobError
 * (blocked, unknown / switched-off model, provider refused) or a CreditError (not enough
 * credits, trial limits). If the provider refuses the job, its credits are refunded at once.
 */
export async function createJob(request: CreateJobInput): Promise<{ jobId: string }> {
  const { jobId } = await prepareJob(request);
  await submitJob(jobId);
  return { jobId };
}

/**
 * Saves a job and holds its credits, but doesn't send it yet (`waiting`): submitJob() sends it.
 * Throws JobError STEP_TAKEN when the step already has a live job (two calls at once).
 */
export async function prepareJob(request: CreateJobInput): Promise<{ jobId: string }> {
  const moderation = await checkModeration(request);
  if (!moderation.allowed) throw new JobError("BLOCKED", moderation.reason);

  const { data: model } = await db()
    .from("models")
    .select("id, provider, endpoint_id, credits, enabled, cost_usd_per_unit, unit_size")
    .eq("id", request.modelId)
    .maybeSingle();
  if (!model) throw new JobError("MODEL_NOT_FOUND", "This AI model doesn't exist.");
  if (!model.enabled || model.provider === "openrouter") {
    // OpenRouter (text) is a direct call, not a job: use generateJson().
    throw new JobError("MODEL_NOT_USABLE", `The model ${model.id} can't run jobs right now.`);
  }

  const { data: job, error } = await db()
    .from("jobs")
    .insert({
      workspace_id: request.workspaceId,
      ad_variant_id: request.adVariantId ?? null,
      ad_project_id: request.adProjectId ?? null,
      step: request.step ?? null,
      waiting: true,
      kind: request.kind,
      model_id: model.id,
      provider: model.provider,
      input: request.input as { [key: string]: Json },
      cost_estimate_usd: modelCostUsd(model, request.units ?? model.unit_size),
    })
    .select("id")
    .single();
  if (error?.code === "23505") {
    throw new JobError("STEP_TAKEN", `The step ${request.step} already has a job.`);
  }
  if (error) throw new Error(`Couldn't create the job: ${error.message}`);

  const credits = request.credits ?? model.credits;
  if (credits > 0) {
    let balance: number;
    try {
      ({ balance } = await reserveCredits({
        workspaceId: request.workspaceId,
        amount: credits,
        jobId: job.id,
      }));
    } catch (cause) {
      await failJob(job.id, cause instanceof Error ? cause.message : "No credits");
      throw cause;
    }
    // took the balance under the low-credit line → email the owners (never throws)
    await notifyLowCredits({ workspaceId: request.workspaceId, balance, spent: credits });
  }
  return { jobId: job.id };
}

/**
 * Sends a prepared job to its provider, with `inputPatch` added to its input (e.g. the audio
 * URL of a finished voice-over). Exactly once: returns false if it was already sent or ended.
 * If the provider refuses, the job fails (credits refunded) and a JobError SUBMIT_FAILED is thrown.
 */
export async function submitJob(jobId: string, inputPatch: Record<string, unknown> = {}) {
  const { data: job, error } = await db()
    .from("jobs")
    .select("id, provider, input, models(endpoint_id)")
    .eq("id", jobId)
    .single();
  if (error) throw new Error(`Couldn't load job ${jobId}: ${error.message}`);
  const input = { ...(job.input as Record<string, unknown>), ...inputPatch };

  // Claim it: only one caller turns waiting → sent.
  const { data: claimed, error: claimError } = await db()
    .from("jobs")
    .update({ waiting: false, input: input as { [key: string]: Json } })
    .eq("id", jobId)
    .eq("waiting", true)
    .eq("status", "queued")
    .select("id");
  if (claimError) throw new Error(`Couldn't send job ${jobId}: ${claimError.message}`);
  if (claimed.length === 0) return false;

  let requestId: string;
  try {
    if (!job.models) throw new Error("its model is gone");
    ({ requestId } = await getProvider(job.provider as JobProviderName).submit(
      job.models.endpoint_id,
      input,
      jobWebhookUrl(job.provider as JobProviderName, job.id),
    ));
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    await failJob(job.id, `The AI provider refused the job: ${reason}`);
    throw new JobError(
      "SUBMIT_FAILED",
      "The AI service couldn't start this job. Your credits were refunded.",
    );
  }

  // If saving fails here, the job still finishes through its webhook / the cron (by job id).
  const { error: startError } = await db().rpc("start_job", {
    p_job_id: job.id,
    p_provider_request_id: requestId,
  });
  if (startError) console.error(`Job ${job.id}: couldn't save the request id`, startError);
  return true;
}

/** Ends a job that won't run (e.g. its voice-over failed): status "failed", credits refunded. */
export function failJob(jobId: string, error: string) {
  return finishJob(jobId, { ok: false, error });
}

// ---------- finish ----------

type Outcome = { ok: true; output: Json; costUsd: number | null } | { ok: false; error: string };

/** Ends a job exactly once (status + credits together, in Postgres). */
async function finishJob(jobId: string, outcome: Outcome) {
  const { data, error } = await db()
    .rpc("finish_job", {
      p_job_id: jobId,
      p_succeeded: outcome.ok,
      p_output: outcome.ok ? outcome.output : undefined,
      p_error: outcome.ok ? undefined : outcome.error,
      p_cost_usd: outcome.ok ? (outcome.costUsd ?? undefined) : undefined,
    })
    .single();
  if (error) throw new Error(`Couldn't finish job ${jobId}: ${error.message}`);
  return data;
}

type JobRow = {
  id: string;
  workspace_id: string;
  kind: JobKind;
  ad_project_id: string | null;
  provider: Database["public"]["Enums"]["ai_provider"];
  provider_request_id: string | null;
  status: JobStatus;
  created_at: string;
  started_at: string | null;
  models: { endpoint_id: string } | null;
};

const JOB_COLUMNS =
  "id, workspace_id, kind, ad_project_id, provider, provider_request_id, status, created_at, started_at, models(endpoint_id)";

async function loadJob(jobId: string): Promise<JobRow | null> {
  const { data, error } = await db().from("jobs").select(JOB_COLUMNS).eq("id", jobId).maybeSingle();
  if (error) throw new Error(`Couldn't load job ${jobId}: ${error.message}`);
  return data;
}

const isFinished = (status: JobStatus) => status === "succeeded" || status === "failed";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
};

function extensionOf(file: ResultFile) {
  const type = file.contentType?.split(";")[0]?.trim() ?? "";
  if (EXTENSIONS[type]) return EXTENSIONS[type];
  const name = file.kind === "url" ? new URL(file.url).pathname : file.name;
  return /\.([a-z0-9]{2,5})$/i.exec(name)?.[1]?.toLowerCase() ?? "bin";
}

/**
 * Copies a job's files to R2 (provider links expire). File names are fixed (output-1.png, …),
 * so a repeated webhook overwrites the same files instead of making copies.
 */
async function saveOutputs(job: JobRow, files: ResultFile[]) {
  return Promise.all(
    files.map(async (file, index) => {
      const key = storageKeys.jobOutput(
        job.workspace_id,
        job.id,
        `output-${index + 1}.${extensionOf(file)}`,
      );
      const stored =
        file.kind === "url"
          ? await uploadFromUrl(file.url, key, {
              aiGenerated: true,
              contentType: file.contentType ?? undefined,
            })
          : {
              ...(await uploadBuffer(key, file.bytes, {
                aiGenerated: true,
                contentType: file.contentType ?? "application/octet-stream",
              })),
              size: file.bytes.byteLength,
            };
      // The key is what counts; the url is stored for convenience (CLAUDE.md storage rules).
      return { key: stored.key, url: stored.url, contentType: file.contentType, size: stored.size };
    }),
  );
}

async function completeJob(
  job: JobRow,
  result:
    | { ok: true; files: ResultFile[]; output: unknown; costUsd: number | null }
    | { ok: false; error: string },
) {
  if (isFinished(job.status)) return { status: job.status, changed: false };
  if (!result.ok) return finishJob(job.id, result);
  const files = await saveOutputs(job, result.files);

  // Nothing is shown before the output safety check (src/server/output-safety.ts).
  let verdict: Awaited<ReturnType<typeof checkJobOutputs>> | null;
  try {
    verdict = await checkJobOutputs(job, files);
  } catch (error) {
    // the check couldn't run (fal busy): the webhook / cron tries again; in the end, give up
    if (Date.now() - new Date(job.started_at ?? job.created_at).getTime() < GIVE_UP_AFTER_MS) {
      throw error;
    }
    console.error(`Job ${job.id}: safety check failed for too long`, error);
    verdict = null;
  }
  if (!verdict?.allowed) {
    await Promise.all(
      files.map((file) =>
        deleteObject(file.key).catch((error: unknown) =>
          console.error(`Couldn't delete ${file.key}`, error),
        ),
      ),
    );
    return finishJob(job.id, {
      ok: false,
      error: verdict
        ? OUTPUT_BLOCKED_ERROR
        : "Couldn't run the safety check on the result, so it isn't shown.",
    });
  }
  return finishJob(job.id, {
    ok: true,
    output: { files, result: result.output } as Json,
    costUsd: result.costUsd,
  });
}

// ---------- webhooks and polling ----------

export type SyncResult =
  | { job: string; result: "finished" | "already-finished"; status: JobStatus }
  | { job: string; result: "still-running" | "ignored"; reason?: string };

/** fal called our webhook (signature + token already checked by the route). */
export async function handleFalWebhook(jobId: string, event: FalWebhookEvent): Promise<SyncResult> {
  const job = await loadJob(jobId);
  if (!job) return { job: jobId, result: "ignored", reason: "unknown job" };
  if (job.provider !== "fal") return { job: jobId, result: "ignored", reason: "not a fal job" };
  if (job.provider_request_id && job.provider_request_id !== event.requestId) {
    return { job: jobId, result: "ignored", reason: "different request" };
  }
  if (isFinished(job.status)) return { job: jobId, result: "already-finished", status: job.status };

  // A failure, or a result too big for the webhook: ask fal itself for the final state.
  if (!event.ok) return syncJob(job, event.error);

  const done = await completeJob(job, {
    ok: true,
    files: event.files,
    output: event.output,
    costUsd: null,
  });
  return {
    job: jobId,
    result: done.changed ? "finished" : "already-finished",
    status: done.status,
  };
}

/**
 * Asks the provider how a job is doing and finishes it if it ended. Safe to call any time.
 * `hint` = an error text we already have (e.g. from a failed webhook).
 */
export async function syncJob(jobOrId: JobRow | string, hint?: string | null): Promise<SyncResult> {
  const job = typeof jobOrId === "string" ? await loadJob(jobOrId) : jobOrId;
  if (!job) return { job: String(jobOrId), result: "ignored", reason: "unknown job" };
  if (isFinished(job.status))
    return { job: job.id, result: "already-finished", status: job.status };
  if (job.provider === "openrouter") return { job: job.id, result: "ignored", reason: "text job" };

  const age = Date.now() - new Date(job.started_at ?? job.created_at).getTime();
  if (!job.provider_request_id || !job.models) {
    // Never reached the provider (e.g. the server stopped mid-way): give the credits back.
    if (age < STUCK_AFTER_MS)
      return { job: job.id, result: "still-running", reason: "not started" };
    const done = await completeJob(job, { ok: false, error: "The job never started." });
    return { job: job.id, result: "finished", status: done.status };
  }

  const provider = getProvider(job.provider);
  const status = await provider.getStatus(job.models.endpoint_id, job.provider_request_id);
  if (status.state === "succeeded") {
    const result = await provider.getResult(job.models.endpoint_id, job.provider_request_id);
    const done = await completeJob(job, { ok: true, ...result });
    return {
      job: job.id,
      result: done.changed ? "finished" : "already-finished",
      status: done.status,
    };
  }
  if (status.state === "failed") {
    const done = await completeJob(job, { ok: false, error: status.error ?? hint ?? "Job failed" });
    return {
      job: job.id,
      result: done.changed ? "finished" : "already-finished",
      status: done.status,
    };
  }
  if (age > GIVE_UP_AFTER_MS) {
    const done = await completeJob(job, {
      ok: false,
      error: "The job took too long and was stopped.",
    });
    return { job: job.id, result: "finished", status: done.status };
  }
  return { job: job.id, result: "still-running" };
}

/**
 * The cron fallback: every unfinished Prodia job (Prodia can't call webhooks) and every job
 * waiting longer than 15 minutes (a lost fal webhook, a crash before submitting).
 */
export async function syncStuckJobs(limit = 50) {
  const stuckSince = new Date(Date.now() - STUCK_AFTER_MS).toISOString();
  const { data: jobs, error } = await db()
    .from("jobs")
    .select(JOB_COLUMNS)
    .in("status", ["queued", "running"])
    // waiting jobs aren't sent yet: the ad orchestrator sends (or cancels) them
    .eq("waiting", false)
    .or(`provider.eq.prodia,created_at.lt.${stuckSince}`)
    .order("created_at")
    .limit(limit);
  if (error) throw new Error(`Couldn't list unfinished jobs: ${error.message}`);

  const results: (SyncResult | { job: string; result: "error"; reason: string })[] = [];
  for (const job of jobs) {
    try {
      results.push(await syncJob(job));
    } catch (cause) {
      // One broken job must not stop the others; it is tried again next run.
      console.error(`Job ${job.id}: sync failed`, cause);
      results.push({
        job: job.id,
        result: "error",
        reason: cause instanceof Error ? cause.message : "",
      });
    }
  }
  return {
    checked: results.length,
    finished: results.filter((item) => item.result === "finished").length,
    stillRunning: results.filter((item) => item.result === "still-running").length,
    errors: results.filter((item) => item.result === "error").length,
    jobs: results,
  };
}
