import { brollNegativePrompt } from "@config/generation";
import type { Database, Json } from "@/lib/supabase/types";

// What each kind of model is sent, what we read back from a finished job, and the render
// task the worker gets. Pure (tested in generation-inputs.test.ts).
// Checked on fal's API pages on 2026-12-18:
//   presenter (fal-ai/kling-video/ai-avatar/v2/*, fal-ai/flashtalk)  in: image_url, audio_url
//                                                                    out: video.url, duration (s)
//   B-roll (fal-ai/kling-video/v3/*/image-to-video)  in: start_image_url, prompt, duration "3"–"15",
//                                                     generate_audio, negative_prompt
//                                                     out: video.url
//   voice (fal-ai/minimax/speech-*)  see speechInput() in src/server/tts.ts; out: audio.url, duration_ms

type AdFormat = Database["public"]["Enums"]["ad_format"];

const isAvatarModel = (endpoint: string) =>
  endpoint === "fal-ai/flashtalk" ||
  endpoint.startsWith("fal-ai/kling-video/ai-avatar/") ||
  endpoint.startsWith("fal-ai/bytedance/omnihuman/");

const isKlingVideo = (endpoint: string) =>
  /^fal-ai\/kling-video\/v\d[^/]*\/(standard|pro)\/image-to-video$/.test(endpoint);

/** Presenter clip: the presenter's portrait speaking the audio. */
export function avatarInput(endpoint: string, options: { imageUrl: string; audioUrl?: string }) {
  if (!isAvatarModel(endpoint)) throw new Error(`No presenter input for the model ${endpoint}.`);
  return {
    image_url: options.imageUrl,
    // filled in when the voice-over is ready (the job waits until then)
    ...(options.audioUrl && { audio_url: options.audioUrl }),
  };
}

/** B-roll clip: a product photo brought to life, no sound (music is added by the worker). */
export function brollInput(
  endpoint: string,
  options: { imageUrl: string; prompt: string; seconds: number },
) {
  if (!isKlingVideo(endpoint)) throw new Error(`No B-roll input for the model ${endpoint}.`);
  const seconds = Math.min(15, Math.max(3, Math.round(options.seconds)));
  return {
    start_image_url: options.imageUrl,
    prompt: options.prompt,
    duration: String(seconds),
    generate_audio: false,
    negative_prompt: brollNegativePrompt,
  };
}

/** A job's output as the job system saves it: files copied to R2 + the provider's answer. */
type JobOutput = { files?: { key: string; url: string }[]; result?: Record<string, unknown> };

const asOutput = (output: Json | null) =>
  (output && typeof output === "object" && !Array.isArray(output) ? output : {}) as JobOutput;

/** The first file of a finished job (the audio or the video), or null. */
export function jobFile(output: Json | null) {
  const file = asOutput(output).files?.[0];
  return file?.key && file.url ? { key: file.key, url: file.url } : null;
}

/** Length of a job's audio / video in seconds, when the model reported it. */
export function jobSeconds(output: Json | null): number | null {
  const result = asOutput(output).result ?? {};
  if (typeof result.duration === "number") return result.duration;
  if (typeof result.duration_ms === "number") return result.duration_ms / 1000;
  return null;
}

// ---------- the render task (the worker's contract) ----------

export type RenderAsset = { key: string; url: string; seconds: number | null };

export type RenderBrandKit = {
  name: string;
  logoKey: string | null;
  logoDarkKey: string | null;
  colors: { primary: string; secondary: string; accent: string };
  font: string;
  ctaText: string | null;
  endCardStyle: string;
  website: string | null;
  instagram: string | null;
};

/**
 * Everything the worker needs to put one ad together in one format. Version it: the worker
 * refuses versions it doesn't know.
 */
export type RenderTaskInput = {
  version: 1;
  projectId: string;
  variantId: string;
  format: AdFormat;
  /** Every format of this ad (each has its own task). */
  formats: AdFormat[];
  /** Said in this order: hook (this ad's own), then the shared body (body + CTA). */
  segments: {
    hook: { voice: RenderAsset; presenter: RenderAsset; text: string };
    body: { voice: RenderAsset; presenter: RenderAsset; text: string; cta: string };
  };
  broll: RenderAsset[];
  language: string;
  captions: { style: string };
  music: string;
  endCard: boolean;
  brandKit: RenderBrandKit | null;
  watermark: boolean;
  /** Text of the trial watermark, e.g. "Made with YourBrand · Free trial" (null = none). */
  watermarkText: string | null;
  /** Rule 5: every output carries an AI-generated label in its metadata. */
  aiLabel: true;
  /** Ad length the script was written for. */
  targetSeconds: number;
};

/** The task input as the database column type (it is plain JSON). */
export const asJson = (value: RenderTaskInput) => value as unknown as { [key: string]: Json };
