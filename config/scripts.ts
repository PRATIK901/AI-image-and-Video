// Ad script settings: languages, lengths and how fast each language is spoken.
// Hook styles: config/hooks.ts. Script writer: src/server/scripts.ts.

export type ScriptLanguageId = "en" | "hi" | "hinglish";

export const scriptLanguages = [
  {
    id: "en",
    name: "English",
    /** Value of the database's ad_language for this language. */
    adLanguage: "english",
    writing: "English, simple Indian English.",
    /** Average speaking speed of an ad voice-over, in words per second (an estimate). */
    wordsPerSecond: 2.5,
  },
  {
    id: "hi",
    name: "Hindi",
    adLanguage: "hindi",
    writing:
      "Hindi in Devanagari script (हिन्दी), simple spoken Hindi as people talk today. Brand and product names may stay in English letters.",
    wordsPerSecond: 2.3,
  },
  {
    id: "hinglish",
    name: "Hinglish",
    adLanguage: "hinglish",
    writing:
      "Hinglish in Roman (English) letters only, never Devanagari: a natural mix of Hindi and English, like 'Yeh serum toh ekdum game changer hai'.",
    wordsPerSecond: 2.4,
  },
] as const satisfies readonly {
  id: ScriptLanguageId;
  name: string;
  adLanguage: "english" | "hindi" | "hinglish";
  writing: string;
  wordsPerSecond: number;
}[];

export const scriptLanguageIds = scriptLanguages.map((language) => language.id) as [
  ScriptLanguageId,
  ...ScriptLanguageId[],
];

export const languageById = (id: ScriptLanguageId) =>
  scriptLanguages.find((language) => language.id === id)!;

/** Every language the database knows (ad_language), with its name. */
export type AdLanguageId =
  "english" | "hindi" | "hinglish" | "tamil" | "telugu" | "bengali" | "marathi";

export const adLanguageNames: Record<AdLanguageId, string> = {
  english: "English",
  hindi: "Hindi",
  hinglish: "Hinglish",
  tamil: "Tamil",
  telugu: "Telugu",
  bengali: "Bengali",
  marathi: "Marathi",
};

/** Shown in "Translate this ad" as "coming soon" (no voices or script rules for them yet). */
export const upcomingLanguages: AdLanguageId[] = ["tamil", "telugu", "bengali", "marathi"];

/** The script language of an ad language, or null when we can't write it yet. */
export const scriptLanguageOf = (language: string) =>
  scriptLanguages.find((item) => item.adLanguage === language) ?? null;

/** Ad lengths in seconds. */
export const scriptDurations = [15, 20, 30] as const;
export type ScriptDuration = (typeof scriptDurations)[number];

export const scriptLimits = {
  /** Hooks written per script (each can be swapped onto the same body). */
  hooks: 5,
  /** A hook should be said within this many seconds. */
  hookSeconds: 5,
  /** Roughly how long the spoken call to action takes. */
  ctaSeconds: 3,
  /** Extra time per sentence end for the voice's pause. */
  pauseSeconds: 0.2,
  hookChars: 220,
  bodyChars: 1500,
  ctaChars: 160,
  offerChars: 120,
} as const;
