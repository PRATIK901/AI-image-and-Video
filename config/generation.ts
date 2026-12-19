// How an ad is made (src/server/orchestrator.ts) and how its progress is shown (/app/ads/<id>).
// Times are ESTIMATES for the "about N min left" line: tune them after real runs.

/** The stages on an ad's timeline, in order. */
export const generationStages = [
  { id: "voice", label: "Voice" },
  { id: "presenter", label: "Presenter" },
  { id: "broll", label: "B-roll" },
  { id: "assembly", label: "Assembly" },
] as const;

export type GenerationStageId = (typeof generationStages)[number]["id"];

/** Typical seconds per stage. The presenter depends on the tier's model. */
export const typicalStageSeconds = {
  voice: 20,
  presenter: { standard: 180, hd: 240, premium: 360 },
  broll: 150,
  assembly: 90,
  /** A translation's presenter: cutting the clips, then Kling LipSync ("about 12 min" on fal). */
  lipsync: 780,
} as const;

/** What a B-roll model is told to avoid (Kling 3.0 `negative_prompt`). */
export const brollNegativePrompt =
  "blur, distortion, low quality, changed packaging, extra text, watermark, logos of other brands, people's faces";

/** Used when the text model can't write B-roll prompts (the ad still gets made). */
export const fallbackBrollPrompts = [
  "Slow push-in on the product on a clean surface, soft natural window light, gentle shadows, the product stays exactly as in the photo, smooth cinematic camera move, vertical framing.",
  "Slow orbit around the product, soft studio light with a subtle highlight sweeping across it, shallow depth of field, the product stays exactly as in the photo, premium ad look.",
];

/** Most B-roll clips per ad (the tier preset says how many). */
export const MAX_BROLL_CLIPS = 4;
