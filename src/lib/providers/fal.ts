import "server-only";

// fal.ai: talking avatars, lip-sync, voice, B-roll video and images.
// Env: FAL_KEY (serverEnv).
// Endpoint IDs and prices come from the database `models` table — never hard-code them.
//
// TODO (generation prompt): check fal's current docs first, then:
//   1. `npm install @fal-ai/client`, call fal.config({ credentials: serverEnv.FAL_KEY }).
//   2. submitFalJob: fal.queue.submit(endpointId, { input, webhookUrl }) -> return request_id.
//   3. verifyFalWebhook: check fal's webhook signature as described in their docs.

export type FalJob = {
  /** e.g. "fal-ai/flashtalk" — read from the models table. */
  endpointId: string;
  /** Model-specific input (image URL, audio URL, prompt, …). */
  input: Record<string, unknown>;
  /** Our webhook receiver; fal calls it when the job finishes. */
  webhookUrl: string;
};

/** Queues a job on fal and returns its request id. Never waits for the result. */
export const submitFalJob: (job: FalJob) => Promise<{ requestId: string }> = async () => {
  throw new Error("Not set up yet: src/lib/providers/fal.ts submitFalJob (see the TODO).");
};

/** Returns true if an incoming webhook request really came from fal. */
export const verifyFalWebhook: (request: Request) => Promise<boolean> = async () => {
  throw new Error("Not set up yet: src/lib/providers/fal.ts verifyFalWebhook (see the TODO).");
};
