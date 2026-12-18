// The pure part of scripts/seed-voices.ts: the sample lines, what a run makes and what it costs.
// No network here (tested in voice-seeding.test.ts). Relative imports with .ts endings: plain
// Node runs this file.

import type { LanguageBoost, VoiceGender, VoiceLanguage, VoiceStyle } from "../../config/voices.ts";

/** One voice in scripts/voice-catalog.ts (a MiniMax system voice in one language). */
export type VoiceSpec = {
  /** MiniMax voice id, exactly as MiniMax writes it. */
  voiceId: string;
  name: string;
  language: VoiceLanguage;
  gender: VoiceGender;
  /** e.g. "American English", "Indian English", "Hindi", "Hinglish". */
  accent: string;
  style: VoiceStyle;
  languageBoost: LanguageBoost;
};

/** What each sample says, in the voice's language (spoken, no product claims). */
export const sampleLines: Record<VoiceLanguage, string> = {
  english:
    "Hi there! This is how your ad could sound with my voice: clear, friendly and easy to follow. Let's tell your customers why they'll love what you make.",
  hindi:
    "नमस्ते! आपके विज्ञापन में मेरी आवाज़ कुछ ऐसी सुनाई देगी: साफ़, अपनापन भरी और सीधे दिल तक पहुँचने वाली। चलिए, आपके ग्राहकों को बताते हैं कि वे आपका प्रोडक्ट क्यों पसंद करेंगे।",
  hinglish:
    "Hi! Aapke ad mein meri awaaz kuch aisi lagegi: clear, friendly aur ekdum relatable. Chaliye, aapke customers ko batate hain ki unhe aapka product kyun pasand aayega.",
};

/** "hindi_male_1_v2/english": one row of the voices table. */
export const voiceKey = (voice: { voiceId: string; language: string }) =>
  `${voice.voiceId}/${voice.language}`;

export type ExistingVoice = {
  provider_voice_id: string;
  language: string;
  preview_audio_key: string | null;
};

/**
 * Which voices get a (new) sample: those without one, or all with `force`. Cost = characters
 * × the model's price (`costUsdPerUnit` per `unitSize` characters, from the models table).
 */
export function planVoices(
  catalog: VoiceSpec[],
  existing: ExistingVoice[],
  options: { force: boolean; costUsdPerUnit: number; unitSize: number },
) {
  const done = new Set(
    existing
      .filter((row) => row.preview_audio_key)
      .map((row) => voiceKey({ voiceId: row.provider_voice_id, language: row.language })),
  );
  const todo = catalog.filter((spec) => options.force || !done.has(voiceKey(spec)));
  const characters = todo.reduce((sum, spec) => sum + sampleLines[spec.language].length, 0);
  const costUsd = (characters / options.unitSize) * options.costUsdPerUnit;
  return { todo, characters, costUsd: Math.ceil(costUsd * 100) / 100 };
}
