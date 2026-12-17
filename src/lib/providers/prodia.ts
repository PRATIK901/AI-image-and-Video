import "server-only";

import { serverEnv } from "../env.ts";
import { providerFetch } from "./http.ts";
import {
  ProviderError,
  type AIProvider,
  type JobResult,
  type JobState,
  type ResultFile,
} from "./types.ts";

// Prodia v2 (checked 2026-12-17 on docs.prodia.com): cheap draft videos and images.
// The `modelEndpoint` is a Prodia job type (e.g. "inference.flux-fast.schnell.txt2img.v2") and
// the input is that job's `config`. Prodia has NO webhooks, so:
// - provider.submit() uses the async API (beta): POST /v2/job/async, then poll
//   GET /v2/job/async/:id/job.json. Results are kept for 1 hour only. Not every job type
//   allows async (those answer HTTP 400): use runProdiaJob() for them.
// - runProdiaJob() is the normal synchronous call (POST /v2/job): the answer IS the result.
//   Only for jobs that take a few seconds (images), never for videos in a web request.
// "?price=true" makes Prodia add { price: { product, dollars } } to the job.

const API = "https://inference.prodia.com/v2";

type ProdiaJob = {
  id: string;
  state?: { current?: string };
  error?: unknown;
  price?: { product?: string; dollars?: number };
};

const headers = (accept: string) => ({
  Authorization: `Bearer ${serverEnv.PRODIA_API_KEY}`,
  Accept: accept,
});

const asyncUrl = (requestId: string, path: string) =>
  `${API}/job/async/${encodeURIComponent(requestId)}/${path}`;

/** Prodia's state words → ours. Async jobs end "processed"; sync jobs end "completed". */
function toState(current: string | undefined): JobState {
  if (current === "processed" || current === "completed") return "succeeded";
  if (current === "failed") return "failed";
  if (current === "created" || current === "queued") return "queued";
  return "running";
}

const errorText = (error: unknown) =>
  error == null ? null : typeof error === "string" ? error : JSON.stringify(error);

async function readJob(requestId: string): Promise<ProdiaJob> {
  const response = await providerFetch("prodia", asyncUrl(requestId, "job.json"), {
    headers: headers("application/json"),
  });
  return (await response.json()) as ProdiaJob;
}

export const prodiaProvider: AIProvider = {
  name: "prodia",
  webhooks: false,

  async submit(modelEndpoint, input) {
    // Prodia can't call a webhook: the job is found by polling getStatus().
    const response = await providerFetch("prodia", `${API}/job/async?price=true`, {
      method: "POST",
      headers: { ...headers("application/json"), "Content-Type": "application/json" },
      body: JSON.stringify({ type: modelEndpoint, config: input }),
    });
    const job = (await response.json()) as ProdiaJob;
    if (!job.id) throw new ProviderError("prodia", "the answer had no job id");
    return { requestId: job.id };
  },

  async getStatus(_modelEndpoint, requestId) {
    const job = await readJob(requestId);
    const state = toState(job.state?.current);
    return {
      state,
      queuePosition: null,
      error: state === "failed" ? (errorText(job.error) ?? "Job failed") : null,
    };
  },

  async getResult(_modelEndpoint, requestId) {
    const job = await readJob(requestId);
    const state = toState(job.state?.current);
    if (state !== "succeeded") {
      throw new ProviderError("prodia", `job ${requestId} is ${state}, not finished`);
    }
    const list = await providerFetch("prodia", asyncUrl(requestId, "output"), {
      headers: headers("application/json"),
    });
    const names = (await list.json()) as string[];
    const files = await Promise.all(
      names.map(async (name): Promise<ResultFile> => {
        const file = await providerFetch(
          "prodia",
          asyncUrl(requestId, `output/${encodeURIComponent(name)}`),
          { headers: headers("*/*") },
        );
        return {
          kind: "bytes",
          name,
          bytes: new Uint8Array(await file.arrayBuffer()),
          contentType: file.headers.get("content-type"),
        };
      }),
    );
    return { output: job, files, costUsd: job.price?.dollars ?? null };
  },
};

/**
 * Runs a quick Prodia job and waits for it (synchronous API). For fast image jobs only.
 * Returns the result files as bytes plus the exact price.
 */
export async function runProdiaJob(
  type: string,
  config: Record<string, unknown>,
): Promise<JobResult> {
  const response = await providerFetch("prodia", `${API}/job?price=true`, {
    method: "POST",
    headers: { ...headers("multipart/form-data"), "Content-Type": "application/json" },
    body: JSON.stringify({ type, config }),
  });
  // The answer has a "job" part (JSON) and one "output" part per file.
  const form = await response.formData();
  const jobPart = form.get("job");
  const job = (
    jobPart instanceof Blob ? JSON.parse(await jobPart.text()) : JSON.parse(String(jobPart))
  ) as ProdiaJob;
  const files = await Promise.all(
    form.getAll("output").map(async (part, index): Promise<ResultFile> => {
      if (!(part instanceof Blob)) throw new ProviderError("prodia", "an output part had no file");
      return {
        kind: "bytes",
        name: part instanceof File && part.name ? part.name : `output-${index + 1}`,
        bytes: new Uint8Array(await part.arrayBuffer()),
        contentType: part.type || null,
      };
    }),
  );
  return { output: job, files, costUsd: job.price?.dollars ?? null };
}
