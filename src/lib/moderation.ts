// Safety messages and choices shared by the server and the tests (no network here).
//
//   blockedMessage(reasons, what)  a polite "we can't use this" that says why, quoting the words
//   OUTPUT_BLOCKED_ERROR           what a user sees when a finished image / video was stopped
//   safetyTargets(job, files)      which finished files of a job get the output safety check

/** Longest text the text model takes (src/server/llm.ts). Forms limit user text to it too. */
export const LLM_MAX_INPUT_CHARS = 4000;

/** Same categories as moderateText() in src/server/llm.ts. */
export type ModerationCategoryId =
  | "adult"
  | "hate"
  | "violence"
  | "real_person"
  | "medical_claim"
  | "income_claim"
  | "fake_testimonial";

export type BlockReason = { category: ModerationCategoryId; detail: string };

/** Why, in plain words (fits after "it"). */
export const categoryExplanations: Record<ModerationCategoryId, string> = {
  adult: "has adult or sexual content",
  hate: "attacks or insults a group of people",
  violence: "mentions violence, weapons or self-harm",
  real_person: "names a real person (we only use AI presenters, never real people)",
  medical_claim:
    "makes a medical or body-result claim (cures, treats, prevents, “clinically proven”)",
  income_claim: "promises earnings or money",
  fake_testimonial: "sounds like a made-up personal review or result",
};

const MAX_QUOTE = 80;

/**
 * "This text can't be used: it names a real person (…) (“Virat Kohli says”). Please change it
 * and try again." Each category once, with the first flagged words quoted.
 */
export function blockedMessage(reasons: BlockReason[], what = "This text") {
  const seen = new Map<ModerationCategoryId, string>();
  for (const reason of reasons) {
    if (!seen.has(reason.category)) seen.set(reason.category, reason.detail.trim());
  }
  if (seen.size === 0) return `${what} can't be used. Please change it and try again.`;
  const parts = [...seen].map(([category, detail]) => {
    const quote = detail.length > MAX_QUOTE ? `${detail.slice(0, MAX_QUOTE - 1)}…` : detail;
    return `it ${categoryExplanations[category]}${quote ? ` (“${quote}”)` : ""}`;
  });
  const list =
    parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join("; ")}; and ${parts.at(-1)}`;
  return `${what} can't be used: ${list}. Please change it and try again.`;
}

/** When the text check itself couldn't run (text model down or not set up). */
export const moderationUnavailable =
  "We couldn't check this text right now, so it wasn't used. Please try again in a minute.";

/** The job error of a result the output safety check stopped (the gallery shows it). */
export const OUTPUT_BLOCKED_ERROR =
  "Our safety check stopped this result, so it isn't shown. Try different notes or another photo.";

/** A job's stored file, as saved in jobs.output.files. */
export type StoredFile = { key: string; url: string; contentType?: string | null };

const isImage = (file: StoredFile) =>
  file.contentType?.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(file.key);
const isVideo = (file: StoredFile) =>
  file.contentType?.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(file.key);

/**
 * Which of a finished job's files are checked before anyone sees them:
 *  - image jobs (image studio sets and tools): every image;
 *  - video jobs outside an ad (image studio "product video"): one frame of each video.
 * An ad's own clips aren't shown on their own: the finished ad is checked by the render worker
 * (its poster frame, POST /api/worker/safety-check).
 */
export function safetyTargets(
  job: { kind: string; ad_project_id: string | null },
  files: StoredFile[],
): { images: string[]; videos: string[] } {
  if (job.kind === "image")
    return { images: files.filter(isImage).map((file) => file.url), videos: [] };
  if (job.kind === "broll" && !job.ad_project_id) {
    return { images: [], videos: files.filter(isVideo).map((file) => file.url) };
  }
  return { images: [], videos: [] };
}
