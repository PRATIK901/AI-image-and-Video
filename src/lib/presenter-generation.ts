// The pure part of scripts/generate-presenters.ts: models + prices, the prompts, what a run will
// make and what it costs, the database row of a presenter. No network here (tested in
// presenter-generation.test.ts). Relative imports with .ts endings: plain Node runs this file.

import {
  ageRangeOf,
  presenterSettings,
  type PresenterGender,
  type PresenterLanguage,
  type PresenterRegion,
  type PresenterSetting,
  type PresenterVibe,
} from "../../config/presenters.ts";
import type { Database } from "./supabase/types.ts";

/** One invented presenter in scripts/presenter-roster.ts. */
export type PresenterSpec = {
  /** Stable id, also the R2 folder: presenters/<slug>/… */
  slug: string;
  /** First name shown in the library (invented person). */
  name: string;
  gender: PresenterGender;
  age: number;
  region: PresenterRegion;
  /** e.g. "South Indian", "East Asian": used in the prompt and shown as a tag. */
  ethnicity: string;
  setting: PresenterSetting;
  vibe: PresenterVibe[];
  /** Skin, hair, clothes: what makes this face different from the others. */
  look: string;
};

// Checked on fal.ai on 2026-12-18 (model page + API tab).
export const presenterImageModel = {
  /** Seedream 4.5: photorealistic, 9:16 preset. */
  endpoint: "fal-ai/bytedance/seedream/v4.5/text-to-image",
  costUsd: 0.04, // per image
} as const;

export const idleVideoModel = {
  /** LTX Video 0.9.8 13B distilled: the cheapest image-to-video on fal with 480p 9:16. */
  endpoint: "fal-ai/ltxv-13b-098-distilled/image-to-video",
  costUsdPerSecond: 0.02, // billed at 24 frames per second (detail pass off)
  frames: 97, // ≈ 4 s at 24 fps (LTX wants 8 × n + 1 frames)
  fps: 24,
} as const;

export const idleVideoSeconds = idleVideoModel.frames / idleVideoModel.fps;
export const idleVideoCostUsd = idleVideoSeconds * idleVideoModel.costUsdPerSecond;

const person = (spec: PresenterSpec) => (spec.gender === "female" ? "woman" : "man");

/** The image prompt. Invented person only: the prompt says so and rules out famous faces. */
export function presenterImagePrompt(spec: PresenterSpec) {
  const scene = presenterSettings.find((setting) => setting.id === spec.setting)!.scene;
  return [
    `Photorealistic vertical 9:16 portrait photo of a fictional, invented person who does not exist: a ${spec.age}-year-old ${spec.ethnicity} ${person(spec)}.`,
    `${spec.look}.`,
    `Setting: ${scene}.`,
    `Head and shoulders, centred, face fully visible and evenly lit, looking straight into the camera lens, mouth gently closed, relaxed natural expression, ${spec.vibe.join(" and ")} feel.`,
    "Natural lighting, realistic skin texture with pores, sharp focus on the eyes, shot like a real UGC video frame.",
    "An ordinary everyday person: must NOT resemble any celebrity, actor, influencer, model, athlete, politician or other real or famous person.",
    "Only one person in the frame. No text, no logos, no watermark, no sunglasses, no hat, nothing covering the face or mouth.",
  ].join(" ");
}

/** fal input for the portrait. */
export const presenterImageInput = (spec: PresenterSpec) => ({
  prompt: presenterImagePrompt(spec),
  image_size: "portrait_16_9", // 9:16 vertical
  num_images: 1,
  enable_safety_checker: true,
});

export const idleVideoPrompt =
  "The same person stays in place and looks into the camera, breathing gently, blinking naturally, with a tiny slow head movement and a soft relaxed expression, mouth closed. Not talking. Static camera, same background and lighting, realistic.";

const idleVideoNegative =
  "talking, speaking, mouth moving, open mouth, laughing, waving, hand gestures, camera movement, zoom, morphing face, distorted face, extra people, text, watermark, blurry, jittery";

/** fal input for the idle preview clip, made from the portrait's public address. */
export const idleVideoInput = (imageUrl: string) => ({
  image_url: imageUrl,
  prompt: idleVideoPrompt,
  negative_prompt: idleVideoNegative,
  resolution: "480p",
  aspect_ratio: "9:16",
  num_frames: idleVideoModel.frames,
  frame_rate: idleVideoModel.fps,
  enable_detail_pass: false,
  enable_safety_checker: true,
});

/** Ad languages a presenter suits: Indian presenters all three, global ones English. */
export const languagesFor = (spec: PresenterSpec): PresenterLanguage[] =>
  spec.region === "india" ? ["english", "hindi", "hinglish"] : ["english"];

type PresenterInsert = Database["public"]["Tables"]["presenters"]["Insert"];

/** The presenter's database row (without file keys). */
export function presenterRow(spec: PresenterSpec, sortOrder: number) {
  return {
    slug: spec.slug,
    name: spec.name,
    gender: spec.gender,
    age_range: ageRangeOf(spec.age),
    region: spec.region,
    ethnicity: spec.ethnicity,
    setting: spec.setting,
    vibe: spec.vibe,
    languages: languagesFor(spec),
    description: `${spec.ethnicity} ${person(spec)}, ${spec.age}. ${spec.look}.`,
    generation_prompt: presenterImagePrompt(spec),
    is_ai_generated: true,
    sort_order: sortOrder,
  } satisfies Omit<PresenterInsert, "source_image_key">;
}

export type ExistingPresenter = {
  slug: string;
  source_image_key: string;
  preview_video_key: string | null;
};

export type GenerationPlan = {
  /** Presenters that get a new portrait. */
  images: PresenterSpec[];
  /** Presenters that get a new idle clip (only with --videos). */
  videos: PresenterSpec[];
  costUsd: number;
};

/**
 * What a run makes: a portrait for presenters that have none (all with `force`), and with
 * `videos` an idle clip for those without one or with a new portrait.
 */
export function planGeneration(
  roster: PresenterSpec[],
  existing: ExistingPresenter[],
  options: { videos: boolean; force: boolean },
): GenerationPlan {
  const bySlug = new Map(existing.map((row) => [row.slug, row]));
  const images = roster.filter((spec) => options.force || !bySlug.has(spec.slug));
  const videos = options.videos
    ? roster.filter((spec) => images.includes(spec) || !bySlug.get(spec.slug)?.preview_video_key)
    : [];
  const costUsd = images.length * presenterImageModel.costUsd + videos.length * idleVideoCostUsd;
  return { images, videos, costUsd: Math.round(costUsd * 100) / 100 };
}

/** Picks roster entries by slug ("--only=meera,arjun"); unknown slugs are an error. */
export function pickPresenters(roster: PresenterSpec[], only: string[] | null) {
  if (!only) return roster;
  const unknown = only.filter((slug) => !roster.some((spec) => spec.slug === slug));
  if (unknown.length) throw new Error(`Not in the roster: ${unknown.join(", ")}`);
  return roster.filter((spec) => only.includes(spec.slug));
}

/** File extension for an image or video content type. */
export function extensionFor(contentType: string | null, fallback: "png" | "mp4") {
  const type = contentType?.split(";")[0].trim();
  const known: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "video/mp4": "mp4",
  };
  return (type && known[type]) || fallback;
}
