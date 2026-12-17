// The shape every AI job provider (fal.ai, Prodia) follows, so the rest of the app
// doesn't care which company runs a model. Get one with getProvider(name) from ./index.ts.
//
// Imports in this folder end in ".ts" and avoid the "@/" shortcut, so the terminal
// script scripts/test-providers.ts can load them with plain Node.js.

/** Providers that run queued jobs. OpenRouter (text) is a direct call: see ./openrouter.ts. */
export type JobProviderName = "fal" | "prodia";

/** Same words as the `job_status` enum of the jobs table. */
export type JobState = "queued" | "running" | "succeeded" | "failed";

export type JobStatus = {
  state: JobState;
  /** Place in the provider's queue, when it tells us (fal only). */
  queuePosition: number | null;
  /** Why the job failed (state "failed"), in the provider's words. */
  error: string | null;
};

/** A file a job produced. Copy it to R2 straight away: provider links expire. */
export type ResultFile =
  | { kind: "url"; url: string; contentType: string | null }
  | { kind: "bytes"; name: string; bytes: Uint8Array; contentType: string | null };

export type JobResult = {
  /** The model's own result JSON (e.g. fal's { images: [...], seed }). */
  output: unknown;
  /** Every file in the result (images, videos, audio). */
  files: ResultFile[];
  /** What the job cost us in USD, if the provider says (Prodia does, fal doesn't). */
  costUsd: number | null;
};

export interface AIProvider {
  readonly name: JobProviderName;
  /**
   * true: the provider calls our webhook URL when a job ends (fal).
   * false: it can't (Prodia), so a background check must poll getStatus().
   */
  readonly webhooks: boolean;
  /**
   * Queues a job and returns at once with the provider's request id; never waits for the
   * result. `modelEndpoint` = the model's `endpoint_id` from the models table.
   */
  submit(
    modelEndpoint: string,
    input: Record<string, unknown>,
    webhookUrl?: string,
  ): Promise<{ requestId: string }>;
  /** Where a job is now. Needs the same model id as submit() (fal builds its URL from it). */
  getStatus(modelEndpoint: string, requestId: string): Promise<JobStatus>;
  /** The finished job's output and files. Throws a ProviderError if it isn't finished. */
  getResult(modelEndpoint: string, requestId: string): Promise<JobResult>;
}

/** Any failed provider call. Never contains our API keys. */
export class ProviderError extends Error {
  readonly provider: JobProviderName | "openrouter";
  /** HTTP status from the provider, or null (network error, bad answer). */
  readonly status: number | null;
  /** true when trying again later may work (busy, rate limit, provider outage). */
  readonly retryable: boolean;

  constructor(provider: ProviderError["provider"], message: string, status: number | null = null) {
    super(`${provider}: ${message}`);
    this.name = "ProviderError";
    this.provider = provider;
    this.status = status;
    this.retryable = status === null || status === 429 || status >= 500;
  }
}
