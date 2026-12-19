import { createClient } from "@supabase/supabase-js";
import type { CaptionCue } from "@/lib/generation-inputs";
import type { Database, Json } from "@/lib/supabase/types";
import type { WorkerEnv } from "./env";

// The render queue in Supabase (functions from supabase/migrations/20261218165522_render_worker.sql,
// callable only with the service-role key).

export type RenderTask = Database["public"]["Tables"]["render_tasks"]["Row"];
export type Queue = ReturnType<typeof createQueue>;

export function createQueue(env: WorkerEnv) {
  const db = createClient<Database>(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const worker = env.WORKER_ID;
  const fail = (what: string, error: { message: string }) => {
    throw new Error(`${what}: ${error.message}`);
  };

  return {
    /** The next task, now ours (or null when the queue is empty). Never given to two workers. */
    async claim(): Promise<RenderTask | null> {
      const { data, error } = await db.rpc("claim_render_task", { p_worker_id: worker });
      if (error) fail("Couldn't claim a task", error);
      return data?.[0] ?? null;
    },

    /** "Still working". false = the task was given to another worker (stop working on it). */
    async heartbeat(taskId: string) {
      const { data, error } = await db.rpc("heartbeat_render_task", {
        p_task_id: taskId,
        p_worker_id: worker,
      });
      if (error) fail("Heartbeat failed", error);
      return data === true;
    },

    async succeed(
      taskId: string,
      result: { outputKey: string; posterKey: string; seconds: number; cues: CaptionCue[] },
    ) {
      const { data, error } = await db.rpc("finish_render_task", {
        p_task_id: taskId,
        p_worker_id: worker,
        p_ok: true,
        p_output_key: result.outputKey,
        p_poster_key: result.posterKey,
        p_duration_seconds: Math.round(result.seconds * 100) / 100,
        // the caption lines in the video (the app's caption editor starts from these)
        p_captions: result.cues as unknown as Json,
      });
      if (error) fail("Couldn't save the result", error);
      return data?.[0] ?? null;
    },

    /** A translation's pieces are cut: `outputKey` = their list (JSON) in R2. */
    async succeedPrep(taskId: string, result: { outputKey: string; seconds: number }) {
      const { data, error } = await db.rpc("finish_render_task", {
        p_task_id: taskId,
        p_worker_id: worker,
        p_ok: true,
        p_output_key: result.outputKey,
        p_duration_seconds: Math.round(result.seconds * 100) / 100,
      });
      if (error) fail("Couldn't save the result", error);
      return data?.[0] ?? null;
    },

    /**
     * A failed attempt: queued again (up to 2 retries) or failed for good (`will_retry`).
     * `final` = no retry (e.g. the safety check stopped it: a new try makes the same video).
     */
    async fail(taskId: string, message: string, final = false) {
      const { data, error } = await db.rpc("finish_render_task", {
        p_task_id: taskId,
        p_worker_id: worker,
        p_ok: false,
        p_error: message,
        ...(final && { p_max_attempts: 0 }),
      });
      if (error) fail("Couldn't save the failure", error);
      return data?.[0] ?? null;
    },

    /** Shutting down: the task goes back to the queue (this attempt isn't counted). */
    async release(taskId: string) {
      const { error } = await db.rpc("release_render_task", {
        p_task_id: taskId,
        p_worker_id: worker,
      });
      if (error) fail("Couldn't release the task", error);
    },
  };
}
