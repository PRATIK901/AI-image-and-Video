import { z } from "zod";
import type { CaptionCue } from "@/lib/generation-inputs";
import type { Json } from "@/lib/supabase/types";

// The caption lines saved on an ad (ad_variants.captions, written after each render), read
// safely in the browser (caption editor) and on the server (src/server/captions.ts).

const wordSchema = z.object({ text: z.string(), start: z.number(), end: z.number() });
const cueSchema = z.object({
  text: z.string(),
  start: z.number(),
  end: z.number(),
  words: z.array(wordSchema).optional(),
});

/** The caption lines, or null when there are none yet (e.g. an ad made before Prompt 30). */
export function readCaptions(value: Json | null | undefined): CaptionCue[] | null {
  const parsed = z.array(cueSchema).min(1).safeParse(value);
  return parsed.success ? parsed.data : null;
}
