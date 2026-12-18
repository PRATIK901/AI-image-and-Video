// Voice library: the choices of the voice picker and the rules of src/server/tts.ts.
// Styles and language boosts are also checked by the database
// (supabase/migrations/…_voice_library.sql): change both together (new migration).
// No "@/" imports here: plain-Node scripts (scripts/seed-voices.ts) import this file too.

/** Ad languages that have voices (values of the database's ad_language). */
export const voiceLanguages = [
  { id: "english", label: "English" },
  { id: "hindi", label: "Hindi" },
  { id: "hinglish", label: "Hinglish" },
] as const;

export const voiceGenders = [
  { id: "female", label: "Female" },
  { id: "male", label: "Male" },
] as const;

export const voiceStyles = [
  { id: "warm", label: "Warm" },
  { id: "energetic", label: "Energetic" },
  { id: "calm", label: "Calm" },
  { id: "professional", label: "Professional" },
  { id: "fun", label: "Fun" },
] as const;

/** MiniMax language_boost values we use: English, Hindi, or a mix ("auto", for Hinglish). */
export const languageBoosts = ["English", "Hindi", "auto"] as const;

/** Speaking speed in the voice picker (1 = the voice's normal speed). */
export const voiceSpeed = { min: 0.9, max: 1.15, step: 0.05, default: 1 } as const;

/** Most characters in one voice-over (MiniMax on fal: 5,000 per request). */
export const TTS_MAX_CHARS = 5000;

export type VoiceLanguage = (typeof voiceLanguages)[number]["id"];
export type VoiceGender = (typeof voiceGenders)[number]["id"];
export type VoiceStyle = (typeof voiceStyles)[number]["id"];
export type LanguageBoost = (typeof languageBoosts)[number];

/** Keeps a speed inside the picker's range, on its 0.05 steps. */
export function clampSpeed(speed: number) {
  if (!Number.isFinite(speed)) return voiceSpeed.default;
  const stepped = Math.round(speed / voiceSpeed.step) * voiceSpeed.step;
  return Math.round(Math.min(voiceSpeed.max, Math.max(voiceSpeed.min, stepped)) * 100) / 100;
}
