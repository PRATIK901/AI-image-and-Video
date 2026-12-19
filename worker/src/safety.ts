import type { WorkerEnv } from "./env";

// Before a finished ad is saved, the app checks its poster frame (POST /api/worker/safety-check,
// output safety check on fal; the keys stay in the app). Blocked → the worker deletes the files
// and fails the task for good (SafetyBlockedError). The app couldn't check → an error: the task
// is tried again later, and nothing unchecked is saved.

/** The message saved on a task the safety check stopped (shown as the ad's error). */
export const SAFETY_BLOCKED_MESSAGE =
  "Blocked by the safety check: this video can't be shown. Contact support if you think this is a mistake.";

export class SafetyBlockedError extends Error {
  constructor() {
    super(SAFETY_BLOCKED_MESSAGE);
    this.name = "SafetyBlockedError";
  }
}

/** true = safe to save. Throws when the app couldn't answer. */
export async function checkPoster(
  env: Pick<WorkerEnv, "APP_URL" | "WORKER_SECRET">,
  taskId: string,
  posterKey: string,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  const response = await fetcher(new URL("/api/worker/safety-check", env.APP_URL), {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.WORKER_SECRET}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ taskId, key: posterKey }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`Safety check failed (HTTP ${response.status})`);
  const answer = (await response.json().catch(() => null)) as { allowed?: unknown } | null;
  if (typeof answer?.allowed !== "boolean") throw new Error("Safety check: unexpected answer");
  return answer.allowed;
}
