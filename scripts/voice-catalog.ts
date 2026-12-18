// The voices scripts/seed-voices.ts puts in the library: MiniMax system voices (list checked on
// platform.minimax.io → "System voice ID" on 2026-12-18). MiniMax doesn't label accents, and it
// has only 3 Hindi voices (2 female, 1 male), so:
// - "American English" = MiniMax's English voices (they sound American; check by listening),
// - "Indian English" and "Hinglish" = the Hindi voices reading English / Roman-script Hinglish
//   (language_boost English / auto). LISTEN to every sample before --publish.
// Voice ids must stay exactly as MiniMax writes them (case and underscores matter).

import type { VoiceSpec } from "../src/lib/voice-seeding.ts";

const hindiVoices = [
  { voiceId: "hindi_female_1_v2", name: "News Anchor", gender: "female", style: "professional" },
  { voiceId: "hindi_female_2_v1", name: "Tranquil Woman", gender: "female", style: "calm" },
  { voiceId: "hindi_male_1_v2", name: "Trustworthy Advisor", gender: "male", style: "warm" },
] as const;

export const voiceCatalog: VoiceSpec[] = [
  // ---------- English, American accent ----------
  {
    voiceId: "English_Upbeat_Woman",
    name: "Upbeat Woman",
    language: "english",
    gender: "female",
    accent: "American English",
    style: "energetic",
    languageBoost: "English",
  },
  {
    voiceId: "English_CalmWoman",
    name: "Calm Woman",
    language: "english",
    gender: "female",
    accent: "American English",
    style: "calm",
    languageBoost: "English",
  },
  {
    voiceId: "English_radiant_girl",
    name: "Radiant Girl",
    language: "english",
    gender: "female",
    accent: "American English",
    style: "fun",
    languageBoost: "English",
  },
  {
    voiceId: "English_Trustworth_Man",
    name: "Trustworthy Man",
    language: "english",
    gender: "male",
    accent: "American English",
    style: "professional",
    languageBoost: "English",
  },
  {
    voiceId: "English_magnetic_voiced_man",
    name: "Magnetic-voiced Man",
    language: "english",
    gender: "male",
    accent: "American English",
    style: "warm",
    languageBoost: "English",
  },
  {
    voiceId: "English_Jovialman",
    name: "Jovial Man",
    language: "english",
    gender: "male",
    accent: "American English",
    style: "fun",
    languageBoost: "English",
  },

  // ---------- English, Indian accent (Hindi voices reading English) ----------
  ...hindiVoices.map((voice) => ({
    ...voice,
    language: "english" as const,
    accent: "Indian English",
    languageBoost: "English" as const,
  })),

  // ---------- Hindi (Devanagari) ----------
  ...hindiVoices.map((voice) => ({
    ...voice,
    language: "hindi" as const,
    accent: "Hindi",
    languageBoost: "Hindi" as const,
  })),

  // ---------- Hinglish (Roman script, Hindi + English mixed) ----------
  ...hindiVoices.map((voice) => ({
    ...voice,
    language: "hinglish" as const,
    accent: "Hinglish",
    languageBoost: "auto" as const,
  })),
];
