import { brollNegativePrompt } from "@config/generation";
import type { Database, Json } from "@/lib/supabase/types";

// What each kind of model is sent, what we read back from a finished job, and the render
// task the worker gets. Pure (tested in generation-inputs.test.ts).
// Checked on fal's API pages on 2026-12-18:
//   presenter (fal-ai/kling-video/ai-avatar/v2/*)  in: image_url, audio_url
//                                                   out: video.url, duration (s)
// Checked on fal's API page on 2026-12-24 (Standard presenter; replaced the deprecated
// fal-ai/flashtalk):
//   presenter (minimax/h3-max/lip-sync/image-to-video)  in: image_url (aspect 0.4–2.5),
//             audio_url (at least 5 s: shorter voice-overs get silence added, see
//             presenterAudioMinSeconds), resolution 480P | 768P | 1080P | 2K (default 768P),
//             enable_transcription, seed, enable_safety_checker   out: video.url, duration (s)
//             $0.05/s at 480p ×1.2 above 15 s. Its landing page says audio is cut at 15 s, its
//             API page says up to 15 minutes: test a 30 s ad before relying on long bodies.
//   B-roll (fal-ai/kling-video/v3/*/image-to-video)  in: start_image_url, prompt, duration "3"–"15",
//                                                     generate_audio, negative_prompt
//                                                     out: video.url
//   voice (fal-ai/minimax/speech-*)  see speechInput() in src/server/tts.ts; out: audio.url, duration_ms
//                                     (no word timestamps: hence the transcript step below)
// Checked on fal's API page on 2026-12-18 ($0.008 per audio minute):
//   transcript (fal-ai/elevenlabs/speech-to-text/scribe-v2)  in: audio_url, language_code
//              ("eng", …; ISO 639-3, Hindi "hin" not listed there: unverified), diarize,
//              tag_audio_events   out: text, words[{ text, start, end (s), type: word | spacing
//              | audio_event }]
// Checked on fal's API page on 2026-12-19 (limits and price in src/lib/lipsync.ts):
//   lip-sync (fal-ai/kling-video/lipsync/audio-to-video)  in: video_url, audio_url
//            (enable_safety_checker left at its default)   out: video.url
// Image studio, checked on fal's API pages on 2026-12-19:
//   image set (fal-ai/bytedance/seedream/v4.5/edit)  in: prompt, image_urls (≤10 references),
//             image_size {width, height}, num_images 1–6 (separate generations), max_images 1
//             out: images[{ url, content_type, width?, height? }]  ($0.04 per image)
//   background remove (fal-ai/bria/background/remove)  in: image_url (no prompt: $0.018)
//             out: image (PNG)
//   upscale (fal-ai/seedvr/upscale/image)  in: image_url, upscale_mode "factor",
//             upscale_factor 1–10, output_format png | jpg | webp  out: image{ url, width, height }
//   animate = brollInput() with the studio's prompt (same Kling image-to-video endpoint)

type AdFormat = Database["public"]["Enums"]["ad_format"];

/** The Standard presenter model (MiniMax H3 Max Lip Sync on fal), sent at 480p. */
export const h3LipSyncEndpoint = "minimax/h3-max/lip-sync/image-to-video";

const isAvatarModel = (endpoint: string) =>
  endpoint === h3LipSyncEndpoint ||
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
    // Standard: the cheapest size (the worker scales every clip to the ad's format anyway)
    ...(endpoint === h3LipSyncEndpoint && { resolution: "480P" }),
  };
}

/**
 * The shortest voice-over a presenter model takes (0 = no limit). Shorter ones are sent with
 * silence added (padMp3); the worker cuts the clip back to the real voice-over's length.
 */
export function presenterAudioMinSeconds(endpoint: string): number {
  // H3 refuses audio under 5 s; a little extra so rounding never lands under it
  return endpoint === h3LipSyncEndpoint ? 5.5 : 0;
}

/**
 * The presenter seconds we pay for when `seconds` are said (for cost estimates): H3 bills at
 * least the padded length and 1.2× for audio over 15 s; the others bill what is said.
 */
export function presenterBilledSeconds(endpoint: string, seconds: number): number {
  if (endpoint !== h3LipSyncEndpoint) return seconds;
  const sent = Math.max(seconds, presenterAudioMinSeconds(endpoint));
  return sent > 15 ? sent * 1.2 : sent;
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

/** The image studio's models (the server picks the enabled model with this endpoint). */
export const studioEndpoints = {
  imageSet: "fal-ai/bytedance/seedream/v4.5/edit",
  cutout: "fal-ai/bria/background/remove",
  upscale: "fal-ai/seedvr/upscale/image",
} as const;

/** A product image set: `count` images of one scene, the product photos as references. */
export function imageSetInput(
  endpoint: string,
  options: { prompt: string; imageUrls: string[]; count: number; width: number; height: number },
) {
  if (endpoint !== studioEndpoints.imageSet) {
    throw new Error(`No image set input for the model ${endpoint}.`);
  }
  if (options.imageUrls.length === 0) throw new Error("An image set needs a product photo.");
  return {
    prompt: options.prompt,
    image_urls: options.imageUrls.slice(0, 10),
    image_size: { width: options.width, height: options.height },
    num_images: Math.min(6, Math.max(1, options.count)),
    max_images: 1,
  };
}

/** Background removal: a transparent PNG of the main subject. */
export function cutoutInput(endpoint: string, options: { imageUrl: string }) {
  if (endpoint !== studioEndpoints.cutout) {
    throw new Error(`No background removal input for the model ${endpoint}.`);
  }
  // no prompt: a prompt costs more ($0.03 instead of $0.018)
  return { image_url: options.imageUrl };
}

/** Upscale by `factor`; PNG keeps transparency (cutouts), JPG keeps photos small. */
export function upscaleInput(
  endpoint: string,
  options: { imageUrl: string; factor: number; png: boolean },
) {
  if (endpoint !== studioEndpoints.upscale) {
    throw new Error(`No upscale input for the model ${endpoint}.`);
  }
  return {
    image_url: options.imageUrl,
    upscale_mode: "factor",
    upscale_factor: options.factor,
    output_format: options.png ? "png" : "jpg",
  };
}

/**
 * One lip-sync piece: the original presenter clip's piece, re-voiced with the same-length piece
 * of the new voice-over. Both URLs are added when the worker has cut the pieces (advanceAd).
 */
export function lipsyncInput(
  endpoint: string,
  options: { videoUrl?: string; audioUrl?: string } = {},
) {
  if (endpoint !== "fal-ai/kling-video/lipsync/audio-to-video") {
    throw new Error(`No lip-sync input for the model ${endpoint}.`);
  }
  return {
    ...(options.videoUrl && { video_url: options.videoUrl }),
    ...(options.audioUrl && { audio_url: options.audioUrl }),
  };
}

/** Word timestamps of a voice-over: the speech-to-text model hears it (no file, words only). */
export function transcriptInput(
  endpoint: string,
  options: { language: "english" | "hindi" | "hinglish" },
) {
  if (endpoint !== "fal-ai/elevenlabs/speech-to-text/scribe-v2") {
    throw new Error(`No transcript input for the model ${endpoint}.`);
  }
  return {
    // Hinglish is said in Hindi but written in Latin letters: let the model detect it
    ...(options.language !== "hinglish" && {
      language_code: options.language === "hindi" ? "hin" : "eng",
    }),
    diarize: false,
    tag_audio_events: false,
    // the audio URL is added when the voice-over is ready (advanceAd)
  };
}

// ---- output safety checks (checked on fal 2026-12-19) ----

/** The safety models (the server picks the enabled model of each type). */
export const safetyEndpoints = {
  nsfw: "fal-ai/x-ailab/nsfw",
  frame: "fal-ai/ffmpeg-api/extract-frame",
} as const;

/** fal checks at most this many images per request (more are ignored). */
export const SAFETY_BATCH = 10;

/** NSFW Checker: up to 10 image links. */
export function safetyCheckInput(endpoint: string, imageUrls: string[]) {
  if (endpoint !== safetyEndpoints.nsfw)
    throw new Error(`No safety input for the model ${endpoint}.`);
  if (imageUrls.length === 0 || imageUrls.length > SAFETY_BATCH) {
    throw new RangeError(`Check 1 to ${SAFETY_BATCH} images at a time.`);
  }
  return { image_urls: imageUrls };
}

/** One flag per image (true = unsafe), or null when the answer has the wrong shape. */
export function safetyFlags(output: unknown, count: number): boolean[] | null {
  const flags = (output as { has_nsfw_concepts?: unknown } | null)?.has_nsfw_concepts;
  if (!Array.isArray(flags) || flags.length !== count) return null;
  return flags.every((flag) => typeof flag === "boolean") ? flags : null;
}

/** The middle frame of a video (a JPG link). */
export function frameInput(endpoint: string, videoUrl: string) {
  if (endpoint !== safetyEndpoints.frame)
    throw new Error(`No frame input for the model ${endpoint}.`);
  return { video_url: videoUrl, frame_type: "middle" };
}

/** The frame's link from extract-frame's answer, or null. */
export function frameUrl(output: unknown): string | null {
  const url = (output as { images?: { url?: unknown }[] } | null)?.images?.[0]?.url;
  return typeof url === "string" && /^https:\/\//.test(url) ? url : null;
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

/** The timed words of a finished transcript job (seconds from the start of its audio), or null. */
export function jobWords(output: Json | null): CaptionWord[] | null {
  const words = asOutput(output).result?.words;
  if (!Array.isArray(words)) return null;
  const timed = words.flatMap((word): CaptionWord[] => {
    const item = word as { text?: unknown; start?: unknown; end?: unknown; type?: unknown };
    if (item.type !== undefined && item.type !== "word") return [];
    if (typeof item.text !== "string" || !item.text.trim()) return [];
    if (typeof item.start !== "number" || typeof item.end !== "number") return [];
    return [{ text: item.text.trim(), start: item.start, end: item.end }];
  });
  return timed.length > 0 ? timed : null;
}

// ---------- the render task (the worker's contract) ----------

/** A word of a caption, with its time in seconds. */
export type CaptionWord = { text: string; start: number; end: number };

/** One caption line on screen (times in seconds from the start of the ad). */
export type CaptionCue = { text: string; start: number; end: number; words?: CaptionWord[] };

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

/** A part (hook or body) said by the presenter: the clip + what is said over it. */
type RenderSegment = {
  voice: RenderAsset;
  presenter: RenderAsset;
  /**
   * A translation: the presenter clip's lip-synced pieces, in order. Joined, they replace
   * `presenter` (the original clip they were cut from).
   */
  parts?: RenderAsset[];
  text: string;
  words: CaptionWord[] | null;
};

/**
 * Everything the worker needs to put one ad together in one format. Version it: the worker
 * refuses versions it doesn't know (3 added `parts`; it still reads 2).
 */
export type RenderTaskInput = {
  version: 3;
  projectId: string;
  variantId: string;
  format: AdFormat;
  /** Every format of this ad (each has its own task). */
  formats: AdFormat[];
  /**
   * Said in this order: hook (this ad's own), then the shared body (body + CTA). `words` = what
   * the speech-to-text step heard (times from the start of that part), or null: then the worker
   * estimates the timing.
   */
  segments: {
    hook: RenderSegment;
    body: RenderSegment & { cta: string };
  };
  broll: RenderAsset[];
  language: string;
  /**
   * Caption style (config/ad-style.ts) and, after the user edited them, the exact lines to show
   * (else the worker makes the lines from the words).
   */
  captions: { style: string; cues?: CaptionCue[] };
  music: string;
  endCard: boolean;
  /** This ad's end-card button text (a template's, or typed in the wizard); else the kit's CTA. */
  endCardText?: string | null;
  brandKit: RenderBrandKit | null;
  watermark: boolean;
  /** Text of the trial watermark, e.g. "Made with YourBrand · Free trial" (null = none). */
  watermarkText: string | null;
  /** Rule 5: every output carries an AI-generated label in its metadata. */
  aiLabel: true;
  /** The small visible "AI-generated" label on the video (wizard toggle; missing = shown). */
  visibleAiLabel?: boolean;
  /** Ad length the script was written for. */
  targetSeconds: number;
};

/** The task input as the database column type (it is plain JSON). */
export const asJson = (value: RenderTaskInput) => value as unknown as { [key: string]: Json };

// ---------- lip-sync prep (a translation's pieces, cut by the worker) ----------

/**
 * A 'lipsync_prep' render task: cut each part's original presenter clip and its new voice-over
 * into `pieces` pieces of the same lengths (splitLipsyncPieces in src/lib/lipsync.ts).
 */
export type LipsyncPrepInput = {
  version: 1;
  projectId: string;
  variantId: string;
  parts: { part: "hook" | "body"; video: RenderAsset; audio: RenderAsset; pieces: number }[];
};

/** What the worker saved (output_key of the prep task, a JSON file): R2 keys per piece. */
export type LipsyncManifest = {
  version: 1;
  parts: { part: "hook" | "body"; pieces: { video: string; audio: string; seconds: number }[] }[];
};

export const prepJson = (value: LipsyncPrepInput) => value as unknown as { [key: string]: Json };

/** A manifest read back from R2, checked (null when it isn't one). */
export function readLipsyncManifest(value: unknown): LipsyncManifest | null {
  const manifest = value as LipsyncManifest | null;
  if (!manifest || manifest.version !== 1 || !Array.isArray(manifest.parts)) return null;
  const ok = manifest.parts.every(
    (part) =>
      (part.part === "hook" || part.part === "body") &&
      Array.isArray(part.pieces) &&
      part.pieces.length > 0 &&
      part.pieces.every(
        (piece) =>
          typeof piece.video === "string" &&
          typeof piece.audio === "string" &&
          typeof piece.seconds === "number",
      ),
  );
  return ok ? manifest : null;
}
