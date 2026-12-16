import "server-only";

// Prodia: cheap draft videos (Wan 2.2 Lightning).
// Env: PRODIA_API_KEY (serverEnv). Requires a Prodia Pro subscription.
// Job types and prices come from the database `models` table — never hard-code them.
//
// TODO (generation prompt): check Prodia's current v2 docs first (docs.prodia.com):
//   POST https://inference.prodia.com/v2/job with header "Authorization: Bearer <key>".
//   Find out whether it supports webhooks or returns the result directly, and adapt this
//   function so the Generate API still never waits for a video.

export type ProdiaJob = {
  /** Prodia job type, read from the models table. */
  type: string;
  /** Model-specific settings (prompt, image, duration, …). */
  config: Record<string, unknown>;
};

/** Starts a Prodia job and returns its id. */
export const submitProdiaJob: (job: ProdiaJob) => Promise<{ jobId: string }> = async () => {
  throw new Error("Not set up yet: src/lib/providers/prodia.ts submitProdiaJob (see the TODO).");
};
