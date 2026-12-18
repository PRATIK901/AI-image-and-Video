import "server-only";

import { z } from "zod";
import { clampSpeed, TTS_MAX_CHARS, type LanguageBoost } from "../../config/voices.ts";
import { runFal } from "../lib/providers/fal.ts";
import { ProviderError } from "../lib/providers/types.ts";
import { uploadFromUrl } from "../lib/r2.ts";

// Text to speech: synthesize(text, voice) → an MP3 in R2, its length, and word timestamps when
// the model gives them. Model: MiniMax Speech 2.8 Turbo on fal (checked 2026-12-18 on its API
// page: input prompt / voice_setting / language_boost / output_format, output { audio.url,
// duration_ms }, no timestamps). It takes a few seconds, so it waits for the answer: call it from
// server code that may wait (the seed script, the render pipeline), never straight from a click
// that should spend credits; those go through createJob().
// Relative imports with .ts endings: scripts/seed-voices.ts runs this file in plain Node.

export type TtsVoice = {
  /** fal endpoint of the voice's model (models.endpoint_id). */
  endpoint: string;
  /** MiniMax voice id (voices.provider_voice_id), e.g. "hindi_female_1_v2". */
  voiceId: string;
  languageBoost: LanguageBoost;
};

export type WordTiming = { word: string; startMs: number; endMs: number };

export type Speech = {
  /** Where the MP3 is in R2. */
  key: string;
  url: string;
  durationMs: number;
  /** Start / end of each word; null when the model doesn't report them (MiniMax doesn't). */
  words: WordTiming[] | null;
  /** Characters sent (the model is priced per 1,000). */
  characters: number;
};

const falSpeech = z.object({
  audio: z.object({ url: z.url(), content_type: z.string().nullish() }),
  duration_ms: z.number().nonnegative(),
});

/** What MiniMax Speech is sent (also by the ad orchestrator's voice jobs). */
export function speechInput(text: string, voice: Omit<TtsVoice, "endpoint">, speed = 1) {
  return {
    prompt: text.trim(),
    voice_setting: {
      voice_id: voice.voiceId,
      speed: clampSpeed(speed),
      // reads numbers like "₹599" or "30%" better; not needed for Devanagari
      english_normalization: voice.languageBoost !== "Hindi",
    },
    language_boost: voice.languageBoost,
    output_format: "url", // the default is hex text
  };
}

/** Says `text` in `voice` and saves the MP3 at `storageKey` in R2 (labelled AI-generated). */
export async function synthesize(
  text: string,
  voice: TtsVoice,
  options: { storageKey: string; speed?: number },
): Promise<Speech> {
  const prompt = text.trim();
  if (!prompt) throw new RangeError("There is nothing to say.");
  if (prompt.length > TTS_MAX_CHARS) {
    throw new RangeError(`A voice-over can be up to ${TTS_MAX_CHARS} characters.`);
  }

  const result = await runFal(voice.endpoint, speechInput(prompt, voice, options.speed));
  const parsed = falSpeech.safeParse(result.output);
  if (!parsed.success) throw new ProviderError("fal", "the voice-over answer had the wrong shape");

  const stored = await uploadFromUrl(parsed.data.audio.url, options.storageKey, {
    contentType: "audio/mpeg",
    aiGenerated: true,
    maxBytes: 20 * 1024 * 1024,
  });
  return {
    key: stored.key,
    url: stored.url,
    durationMs: Math.round(parsed.data.duration_ms),
    words: null,
    characters: prompt.length,
  };
}
