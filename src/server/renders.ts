import "server-only";

import { getPublicUrl } from "@/lib/r2";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { storageKeys } from "@/lib/uploads";
import { advanceAd } from "@/server/orchestrator";
import { notifyAdFinished } from "@/server/notifications";
import { checkImageUrls } from "@/server/output-safety";
import { rewardReferralForAd } from "@/server/referrals";

// After the render worker finishes a task (POST /api/worker/callback). The task row itself was
// already updated by the worker (finish_render_task) and the ad's status by the database
// trigger; here the app adds what the trigger doesn't: the ad's poster, length, AI label and
// the caption lines in the video (the caption editor starts from these).
// A translation's lip-sync prep task (the worker cut its pieces) moves the translation on
// instead: its pieces are sent to lip-sync, or it shows "Needs retry" (advanceAd).
// Reads the task from the database (never trusts the request body). Safe to call many times.

export type RenderCallbackResult =
  { result: "ignored"; reason: string } | { result: "saved"; status: "succeeded" | "failed" };

export async function handleRenderCallback(taskId: string): Promise<RenderCallbackResult> {
  const db = createSupabaseAdminClient();
  const { data: task } = await db
    .from("render_tasks")
    .select(
      "id, ad_project_id, ad_variant_id, kind, format, status, poster_key, duration_seconds, captions",
    )
    .eq("id", taskId)
    .maybeSingle();
  if (!task) return { result: "ignored", reason: "unknown task" };
  if (task.kind === "lipsync_prep") {
    if (task.status !== "succeeded" && task.status !== "failed") {
      return { result: "ignored", reason: `task is ${task.status}` };
    }
    if (task.ad_project_id) await advanceAd(task.ad_project_id);
    return { result: "saved", status: task.status };
  }
  if (task.status === "failed") {
    // the database trigger marked the version failed; once the whole ad ended, email its owner
    if (task.ad_project_id) await notifyAdFinished(task.ad_project_id);
    return { result: "saved", status: "failed" };
  }
  if (task.status !== "succeeded") return { result: "ignored", reason: `task is ${task.status}` };

  const { data: variant } = await db
    .from("ad_variants")
    .select("id, formats, thumbnail_key, captions")
    .eq("id", task.ad_variant_id)
    .maybeSingle();
  if (!variant) return { result: "ignored", reason: "unknown ad" };

  // the poster of the ad's first format (usually 9:16) wins; any poster beats none
  const first = task.format === variant.formats[0];
  const usePoster = Boolean(task.poster_key) && (!variant.thumbnail_key || first);
  // every format shows the same lines; take the first format's (or any, while there are none)
  const useCaptions = task.captions !== null && (!variant.captions || first);
  const { error } = await db
    .from("ad_variants")
    .update({
      ai_label_embedded: true,
      ...(usePoster && { thumbnail_key: task.poster_key }),
      ...(task.duration_seconds && { duration_seconds: task.duration_seconds }),
      ...(useCaptions && { captions: task.captions }),
    })
    .eq("id", variant.id);
  if (error) throw new Error(`Couldn't save the ad's poster: ${error.message}`);
  // the last format of the last version finished → "Your ad is ready" (with this poster)
  if (task.ad_project_id) {
    await notifyAdFinished(task.ad_project_id);
    // a referred workspace's first finished ad → both sides get their bonus (once)
    await rewardReferralForAd(task.ad_project_id);
  }
  return { result: "saved", status: "succeeded" };
}

// ---------------------------------------------------------------------------
// safety check of a finished render (POST /api/worker/safety-check)
// ---------------------------------------------------------------------------

export type PosterCheckResult =
  { result: "ignored"; reason: string } | { result: "checked"; allowed: boolean };

/**
 * The worker asks before saving a finished ad: is its poster frame safe? The task is read from
 * the database and the frame must be one of its own render files (never any other key).
 * Unsafe → logged for review; the worker deletes the files and fails the task for good.
 */
export async function checkRenderPoster(
  taskId: string,
  posterKey: string,
): Promise<PosterCheckResult> {
  const { data: task } = await createSupabaseAdminClient()
    .from("render_tasks")
    .select("id, workspace_id, ad_project_id, ad_variant_id, kind, status")
    .eq("id", taskId)
    .maybeSingle();
  if (!task) return { result: "ignored", reason: "unknown task" };
  if (task.kind !== "render" || task.status !== "running") {
    return { result: "ignored", reason: `task is ${task.kind} / ${task.status}` };
  }
  const folder = storageKeys.render(task.workspace_id, task.ad_variant_id, "");
  if (!posterKey.startsWith(folder) || posterKey.includes("..") || !/\.jpe?g$/i.test(posterKey)) {
    return { result: "ignored", reason: "not this task's poster" };
  }
  const verdict = await checkImageUrls(
    [getPublicUrl(posterKey)],
    {
      surface: "ad_render",
      workspaceId: task.workspace_id,
      target: { table: "ad_variants", id: task.ad_variant_id },
    },
    { renderTaskId: task.id, adProjectId: task.ad_project_id },
  );
  return { result: "checked", allowed: verdict.allowed };
}
