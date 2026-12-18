import {
  languageById,
  scriptLimits,
  type ScriptDuration,
  type ScriptLanguageId,
} from "@config/scripts";

// How long a script takes to say out loud (an estimate: words ÷ the language's speaking speed,
// plus a short pause per sentence). Used by the script writer (word targets) and live in the
// script editor. Speeds are in config/scripts.ts; tune them once real voices are tested.

/** Spoken words in `text`. Numbers count as the words they are said with ("599" ≈ 3 words). */
export function countSpokenWords(text: string) {
  let words = 0;
  for (const token of text.split(/\s+/)) {
    if (!/[\p{L}\p{N}]/u.test(token)) continue; // punctuation or emoji only
    const digits = token.replace(/\D/g, "").length;
    words += digits <= 2 ? 1 : digits === 3 ? 3 : 4;
  }
  return words;
}

/** Sentence ends (. ! ? and the Devanagari full stop ।); at least 1 for non-empty text. */
export function countSentences(text: string) {
  if (!text.trim()) return 0;
  return Math.max(1, (text.match(/[.!?।]+(?=\s|$)/g) ?? []).length);
}

const round = (seconds: number) => Math.round(seconds * 10) / 10;

/** Seconds to say `text` in `language` at the voice's `speed` (1 = normal), to one decimal. */
export function speakingSeconds(text: string, language: ScriptLanguageId, speed = 1) {
  const { wordsPerSecond } = languageById(language);
  return round(
    (countSpokenWords(text) / wordsPerSecond + countSentences(text) * scriptLimits.pauseSeconds) /
      speed,
  );
}

export type ScriptParts = { hook: string; body: string; cta: string };

export type ScriptTiming = {
  hook: number;
  body: number;
  cta: number;
  total: number;
  /** The ad length (15 / 20 / 30). */
  limit: number;
  fits: boolean;
  /** Plain-language problems, e.g. "About 23 s: 3 s too long for a 20-second ad…". */
  warnings: string[];
};

/** Timing of hook + body + CTA against the ad length (at the voice's speed), with warnings. */
export function scriptTiming(
  parts: ScriptParts,
  language: ScriptLanguageId,
  duration: ScriptDuration,
  speed = 1,
): ScriptTiming {
  const hook = speakingSeconds(parts.hook, language, speed);
  const body = speakingSeconds(parts.body, language, speed);
  const cta = speakingSeconds(parts.cta, language, speed);
  const total = round(hook + body + cta);
  const warnings: string[] = [];
  if (hook > scriptLimits.hookSeconds) {
    warnings.push(
      `The hook takes about ${hook} s. Keep it under ${scriptLimits.hookSeconds} s so it lands before people scroll.`,
    );
  }
  if (total > duration) {
    warnings.push(
      `About ${total} s: ${round(total - duration)} s too long for a ${duration}-second ad. Shorten the body or the hook.`,
    );
  }
  return { hook, body, cta, total, limit: duration, fits: total <= duration, warnings };
}

/** Word targets for the script writer, so the script fits the ad length. */
export function wordBudget(language: ScriptLanguageId, duration: ScriptDuration) {
  const { wordsPerSecond } = languageById(language);
  const hookSeconds = scriptLimits.hookSeconds - 1; // aim a little under the limit
  const bodySeconds = duration - hookSeconds - scriptLimits.ctaSeconds;
  return {
    hook: Math.round(hookSeconds * wordsPerSecond),
    // 85%: leaves room for pauses and a slower voice
    body: Math.max(5, Math.floor(bodySeconds * wordsPerSecond * 0.85)),
    cta: Math.round(scriptLimits.ctaSeconds * wordsPerSecond),
  };
}
