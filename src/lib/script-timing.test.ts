import { describe, expect, it } from "vitest";
import {
  countSentences,
  countSpokenWords,
  scriptTiming,
  speakingSeconds,
  wordBudget,
} from "./script-timing";
import { voiceSpeed } from "@config/voices";

describe("countSpokenWords", () => {
  it("counts words, skips punctuation and emoji, and counts numbers as they are said", () => {
    expect(countSpokenWords("Meet the serum — your new favourite! ✨")).toBe(6);
    expect(countSpokenWords("Just ₹599 today")).toBe(5); // "five ninety-nine" ≈ 3 words
    expect(countSpokenWords("Only 15 ml")).toBe(3);
    expect(countSpokenWords("₹1,299")).toBe(4);
    expect(countSpokenWords("   ")).toBe(0);
  });

  it("works for Hindi in Devanagari", () => {
    expect(countSpokenWords("यह सीरम आपकी त्वचा को चमकदार दिखाता है।")).toBe(8);
  });
});

describe("countSentences", () => {
  it("counts sentence ends, including the Devanagari full stop", () => {
    expect(countSentences("One. Two! Three?")).toBe(3);
    expect(countSentences("एक। दो।")).toBe(2);
    expect(countSentences("no full stop")).toBe(1);
    expect(countSentences("")).toBe(0);
  });
});

describe("speakingSeconds", () => {
  it("is words ÷ the language's speed plus a short pause per sentence", () => {
    // 10 words / 2.5 per second + 1 sentence × 0.2 s
    expect(speakingSeconds("one two three four five six seven eight nine ten.", "en")).toBe(4.2);
    // Hindi is spoken a little slower: 10 / 2.3 + 0.2
    expect(speakingSeconds("एक दो तीन चार पाँच छह सात आठ नौ दस।", "hi")).toBe(4.5);
    // a faster voice: 4.2 s at 1.1× ≈ 3.8 s
    expect(speakingSeconds("one two three four five six seven eight nine ten.", "en", 1.1)).toBe(
      3.8,
    );
  });
});

describe("scriptTiming", () => {
  const words = (count: number) => Array.from({ length: count }, () => "word").join(" ") + ".";

  it("adds up hook, body and CTA and says when it fits", () => {
    const timing = scriptTiming({ hook: words(8), body: words(25), cta: words(6) }, "en", 20);
    expect(timing).toMatchObject({
      hook: 3.4,
      body: 10.2,
      cta: 2.6,
      total: 16.2,
      limit: 20,
      fits: true,
    });
    expect(timing.warnings).toEqual([]);
  });

  it("warns when the script is too long, or the hook is slow", () => {
    const timing = scriptTiming({ hook: words(15), body: words(40), cta: words(6) }, "en", 15);
    expect(timing.fits).toBe(false);
    expect(timing.warnings).toEqual([
      "The hook takes about 6.2 s. Keep it under 5 s so it lands before people scroll.",
      "About 25 s: 10 s too long for a 15-second ad. Shorten the body or the hook.",
    ]);
  });
});

describe("scriptTiming with the chosen voice and language", () => {
  const words = (count: number) => Array.from({ length: count }, () => "word").join(" ") + ".";
  const script = { hook: words(10), body: words(30), cta: words(8) };

  it("uses the voice speed: the slowest voice can push a fitting script over the limit", () => {
    const normal = scriptTiming(script, "en", 20);
    const slowest = scriptTiming(script, "en", 20, voiceSpeed.min);
    const fastest = scriptTiming(script, "en", 20, voiceSpeed.max);
    expect(normal).toMatchObject({ total: 19.8, fits: true });
    expect(slowest.total).toBeGreaterThan(20);
    expect(slowest.fits).toBe(false);
    expect(fastest.total).toBeLessThan(normal.total);
  });

  it("times Hinglish (Latin letters) at its own speed, between English and Hindi", () => {
    const line = "Yeh serum light hai aur jaldi absorb hota hai, try karo.";
    const english = speakingSeconds(line, "en");
    const hinglish = speakingSeconds(line, "hinglish");
    const hindi = speakingSeconds(line, "hi");
    expect(countSpokenWords(line)).toBe(11);
    expect(hinglish).toBeGreaterThan(english);
    expect(hinglish).toBeLessThan(hindi);
  });
});

describe("wordBudget", () => {
  it("gives word targets that fit the ad length", () => {
    expect(wordBudget("en", 20)).toEqual({ hook: 10, body: 27, cta: 8 });
    expect(wordBudget("en", 15)).toEqual({ hook: 10, body: 17, cta: 8 });
    expect(wordBudget("hi", 30).body).toBeLessThan(wordBudget("en", 30).body);
  });
});
