import "server-only";

import {
  frameInput,
  frameUrl,
  SAFETY_BATCH,
  safetyCheckInput,
  safetyFlags,
} from "@/lib/generation-inputs";
import { safetyTargets, type StoredFile } from "@/lib/moderation";
import { runFal } from "@/lib/providers/fal";
import { ProviderError } from "@/lib/providers/types";
import { getEnabledModels } from "@/server/models";
import { logModerationBlock, type ModerationContext } from "@/server/moderation";

// The output safety check: finished images and one frame of each video are checked by an NSFW
// classifier on fal BEFORE anyone sees them (models: types safety_check + frame_extract in the
// models table, seeded by scripts/seed-models.ts; inputs in src/lib/generation-inputs.ts).
//
//   checkJobOutputs(job, files)   called by the job system when a job succeeds (jobs.ts): an
//                                 unsafe result fails the job (credits refunded, files deleted)
//   checkImageUrls(urls, context) any finished picture, e.g. a rendered ad's poster frame
//                                 (POST /api/worker/safety-check from the render worker)
//
// Errors (fal down) are thrown: the job / render is tried again later, nothing unchecked is
// shown. Switching the safety_check model off in the models table turns the check off
// (an emergency switch; every skipped check is logged to the server console).

export type SafetyVerdict =
  { allowed: true; checked: boolean } | { allowed: false; flagged: string[] };

async function safetyModels() {
  const [nsfw, frames] = await Promise.all([
    getEnabledModels("safety_check"),
    getEnabledModels("frame_extract"),
  ]);
  return { nsfw: nsfw[0] ?? null, frame: frames[0] ?? null };
}

/** true for each unsafe image (in batches of 10). */
async function nsfwFlags(endpoint: string, urls: string[]) {
  const flags: boolean[] = [];
  for (let start = 0; start < urls.length; start += SAFETY_BATCH) {
    const batch = urls.slice(start, start + SAFETY_BATCH);
    const { output } = await runFal(endpoint, safetyCheckInput(endpoint, batch));
    const answer = safetyFlags(output, batch.length);
    if (!answer) throw new ProviderError("fal", "the safety check's answer had the wrong shape");
    flags.push(...answer);
  }
  return flags;
}

async function checkUrls(
  images: string[],
  videos: string[],
  context: ModerationContext,
  details: Record<string, unknown> = {},
): Promise<SafetyVerdict> {
  if (images.length === 0 && videos.length === 0) return { allowed: true, checked: false };
  const { nsfw, frame } = await safetyModels();
  if (!nsfw || (videos.length > 0 && !frame)) {
    console.warn(`Output safety check skipped (${context.surface}): no enabled safety model.`);
    return { allowed: true, checked: false };
  }
  // a video is checked through its middle frame
  const frames = await Promise.all(
    videos.map(async (video) => {
      const { output } = await runFal(frame!.endpoint_id, frameInput(frame!.endpoint_id, video));
      const url = frameUrl(output);
      if (!url) throw new ProviderError("fal", "the frame answer had the wrong shape");
      return url;
    }),
  );
  const checked = [...images, ...frames];
  const sources = [...images, ...videos];
  const flags = await nsfwFlags(nsfw.endpoint_id, checked);
  const flagged = sources.filter((_, index) => flags[index]);
  if (flagged.length === 0) return { allowed: true, checked: true };

  await logModerationBlock("moderation.output_blocked", context, {
    model: nsfw.slug,
    flagged,
    checked: sources.length,
    ...details,
  });
  return { allowed: false, flagged };
}

/** Checks finished pictures (e.g. a rendered ad's poster). */
export function checkImageUrls(
  urls: string[],
  context: ModerationContext,
  details?: Record<string, unknown>,
) {
  return checkUrls(urls, [], context, details);
}

/** Checks what a finished job made (see safetyTargets() for which jobs and files). */
export function checkJobOutputs(
  job: { id: string; workspace_id: string; kind: string; ad_project_id: string | null },
  files: StoredFile[],
) {
  const { images, videos } = safetyTargets(job, files);
  return checkUrls(
    images,
    videos,
    {
      surface: videos.length > 0 ? "video_output" : "image_output",
      workspaceId: job.workspace_id,
      target: { table: "jobs", id: job.id },
    },
    { kind: job.kind },
  );
}
