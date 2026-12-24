import { readFileSync } from "node:fs";
import path from "node:path";
import { storageKeys } from "../../src/lib/uploads";
import { db, waitFor } from "./db";
import { e2e } from "./env";
import { putFile } from "./services";

// Plays the render worker (/worker) for an ad, through the same steps and the same database
// functions: claim → upload MP4 + poster → app's safety check → finish → app's callback.
// The real worker's FFmpeg work has its own tests (npm run worker:test).

const fixture = (name: string) => readFileSync(path.join(__dirname, "..", "fixtures", name));
const WORKER_ID = "e2e-worker";

async function app(path: string, body: unknown) {
  const response = await fetch(`${e2e.appUrl}${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${e2e.workerSecret}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok)
    throw new Error(`${path} answered ${response.status}: ${await response.text()}`);
  return (await response.json()) as Record<string, unknown>;
}

/** Waits for the ad's render tasks (= every AI part finished), then renders them all. */
export async function renderAd(projectId: string) {
  const count = await waitFor("the ad's render tasks", async () => {
    const { count } = await db()
      .from("render_tasks")
      .select("id", { count: "exact", head: true })
      .eq("ad_project_id", projectId);
    return count ?? 0;
  });

  for (let done = 0; done < count;) {
    const { data, error } = await db().rpc("claim_render_task", { p_worker_id: WORKER_ID });
    if (error) throw new Error(`claim_render_task: ${error.message}`);
    const task = data?.[0];
    if (!task) break;
    const outputKey = storageKeys.render(
      task.workspace_id,
      task.ad_variant_id,
      `ad-e2e-${done}.mp4`,
    );
    const posterKey = storageKeys.render(
      task.workspace_id,
      task.ad_variant_id,
      `poster-e2e-${done}.jpg`,
    );
    await putFile(outputKey, fixture("clip.mp4"), "video/mp4");
    await putFile(posterKey, fixture("poster.jpg"), "image/jpeg");

    const safety = await app("/api/worker/safety-check", { taskId: task.id, key: posterKey });
    if (safety.allowed !== true) throw new Error("The safety check blocked the test video.");

    const finished = await db().rpc("finish_render_task", {
      p_task_id: task.id,
      p_worker_id: WORKER_ID,
      p_ok: true,
      p_output_key: outputKey,
      p_poster_key: posterKey,
      p_duration_seconds: 1,
      p_captions: [],
    });
    if (finished.error) throw new Error(`finish_render_task: ${finished.error.message}`);
    await app("/api/worker/callback", { taskId: task.id });
    done++;
  }
}
