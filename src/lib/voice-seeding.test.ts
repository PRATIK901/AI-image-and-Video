import { describe, expect, it } from "vitest";
import { clampSpeed, languageBoosts, voiceStyles } from "@config/voices";
import { voiceCatalog } from "../../scripts/voice-catalog";
import { planVoices, sampleLines, voiceKey } from "./voice-seeding";

const price = { costUsdPerUnit: 0.06, unitSize: 1000 };

describe("voice catalog", () => {
  it("has English (US + Indian), Hindi and Hinglish voices, women and men", () => {
    const has = (language: string, gender: string, accent?: string) =>
      voiceCatalog.some(
        (voice) =>
          voice.language === language &&
          voice.gender === gender &&
          (!accent || voice.accent === accent),
      );
    for (const gender of ["female", "male"]) {
      expect(has("english", gender, "American English")).toBe(true);
      expect(has("english", gender, "Indian English")).toBe(true);
      expect(has("hindi", gender)).toBe(true);
      expect(has("hinglish", gender)).toBe(true);
    }
  });

  it("uses each voice once per language, with values the database accepts", () => {
    const keys = voiceCatalog.map(voiceKey);
    expect(new Set(keys).size).toBe(keys.length);
    for (const voice of voiceCatalog) {
      expect(voiceStyles.map((style) => style.id)).toContain(voice.style);
      expect(languageBoosts).toContain(voice.languageBoost);
      expect(voice.accent.length).toBeLessThanOrEqual(40);
      expect(voice.voiceId).toBe(voice.voiceId.trim()); // MiniMax: exact id, no spaces around
    }
  });

  it("tells MiniMax the language: English, Hindi, or auto for Hinglish", () => {
    for (const voice of voiceCatalog) {
      const expected = { english: "English", hindi: "Hindi", hinglish: "auto" }[voice.language];
      expect(voice.languageBoost, voiceKey(voice)).toBe(expected);
    }
  });
});

describe("sampleLines", () => {
  it("are short, Hindi in Devanagari and Hinglish in Roman letters", () => {
    for (const line of Object.values(sampleLines)) expect(line.length).toBeLessThanOrEqual(300);
    expect(sampleLines.hindi).toMatch(/[ऀ-ॿ]/);
    expect(sampleLines.hinglish).not.toMatch(/[ऀ-ॿ]/);
    expect(sampleLines.english).not.toMatch(/[ऀ-ॿ]/);
  });
});

describe("planVoices", () => {
  it("makes samples only for voices without one, priced per 1,000 characters", () => {
    const [first, second] = voiceCatalog;
    const existing = [
      { provider_voice_id: first.voiceId, language: first.language, preview_audio_key: "a.mp3" },
      { provider_voice_id: second.voiceId, language: second.language, preview_audio_key: null },
    ];
    const plan = planVoices([first, second], existing, { force: false, ...price });
    expect(plan.todo).toEqual([second]);
    expect(plan.characters).toBe(sampleLines.english.length);
    expect(plan.costUsd).toBe(0.01); // rounded up to the cent

    expect(planVoices([first, second], existing, { force: true, ...price }).todo).toHaveLength(2);
  });

  it("costs about $0.15 for the whole catalog", () => {
    expect(planVoices(voiceCatalog, [], { force: false, ...price }).costUsd).toBe(0.15);
  });
});

describe("clampSpeed", () => {
  it("keeps the speed between 0.9× and 1.15× on 0.05 steps", () => {
    expect(clampSpeed(1)).toBe(1);
    expect(clampSpeed(1.07)).toBe(1.05);
    expect(clampSpeed(0.5)).toBe(0.9);
    expect(clampSpeed(2)).toBe(1.15);
    expect(clampSpeed(Number.NaN)).toBe(1);
  });
});
