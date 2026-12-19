// Choices of the create-ad wizard (/app/create): its steps, caption styles, music moods, formats
// and the example video shown for each tier. Prices come from the models table (never here).

/** The wizard's steps, in order. `id` is used in the address and in saved drafts. */
export const wizardSteps = [
  { id: "product", label: "Product" },
  { id: "script", label: "Script" },
  { id: "presenter", label: "Presenter" },
  { id: "voice", label: "Voice & language" },
  { id: "style", label: "Style" },
  { id: "formats", label: "Formats" },
  { id: "review", label: "Review" },
] as const;

export type WizardStepId = (typeof wizardSteps)[number]["id"];

/** How the captions look on the video (the render worker draws them the same way). */
export const captionStyles = [
  { id: "bold-pop", label: "Bold pop", description: "Big, bold words that pop in one by one." },
  { id: "minimal", label: "Minimal", description: "Small, clean lines at the bottom." },
  { id: "karaoke", label: "Karaoke", description: "The word being said lights up in your colour." },
  { id: "boxed", label: "Boxed", description: "White text on a dark box, easy to read anywhere." },
  { id: "emoji", label: "Emoji", description: "Bold captions with a fitting emoji now and then." },
] as const;

export const musicMoods = [
  { id: "upbeat", label: "Upbeat" },
  { id: "calm", label: "Calm" },
  { id: "festive", label: "Festive" },
  { id: "none", label: "No music" },
] as const;

/** Video shapes. 9:16 is always the first (default) one. */
export const adFormats = [
  { id: "9:16", label: "Vertical 9:16", hint: "Reels, Shorts, Stories", ratio: "9 / 16" },
  { id: "4:5", label: "Portrait 4:5", hint: "Instagram & Facebook feed", ratio: "4 / 5" },
  { id: "1:1", label: "Square 1:1", hint: "Feeds and marketplaces", ratio: "1 / 1" },
] as const;

/**
 * Editing a finished ad's captions (/app/ads/<id> → Edit captions). Only the video is put
 * together again (no AI, no credits), so it is free but limited per ad.
 */
export const captionEdits = {
  /** Re-renders per ad after editing its captions. */
  maxRerenders: 5,
  /** Letters per caption line (long lines shrink, then wrap onto two lines). */
  maxLineChars: 60,
} as const;

/** How many hook variations an ad can have (each is the same ad with a new first seconds). */
export const hookVariations = { min: 1, max: 5 } as const;

/**
 * "Make more variations" on a finished ad (/app/ads/<id>): new hooks on the same body, B-roll
 * and settings. Each costs the tier's extra-hook price (models table, `credits_per_hook`).
 */
export const moreVariations = {
  /** Ads one ad project can have in all (main ad + hook variations). */
  maxAds: 10,
  /** New hooks per order. */
  maxPerOrder: hookVariations.max,
} as const;

/** "Translate this ad" on a finished version (src/server/translations.ts). */
export const translations = {
  /** Most translations one ad project may have (every version, every language). */
  maxPerAd: 12,
} as const;

/** Sample ad (config/samples.ts) shown as the example of each tier. Replace with real ads. */
export const tierExamples = {
  standard: "sample-03",
  hd: "sample-02",
  premium: "sample-01",
} as const;

export type CaptionStyleId = (typeof captionStyles)[number]["id"];
export type MusicMoodId = (typeof musicMoods)[number]["id"];
export type AdFormatId = (typeof adFormats)[number]["id"];
