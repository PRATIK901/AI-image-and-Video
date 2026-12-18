import { beforeEach, describe, expect, it, vi } from "vitest";

// synthesize() with fal and R2 replaced by stand-ins.
vi.mock("server-only", () => ({}));

const fake = vi.hoisted(() => ({
  runFal: vi.fn(),
  uploadFromUrl: vi.fn(),
}));
vi.mock("../lib/providers/fal.ts", () => ({ runFal: fake.runFal }));
vi.mock("../lib/r2.ts", () => ({ uploadFromUrl: fake.uploadFromUrl }));

const { synthesize } = await import("./tts");
const { ProviderError } = await import("../lib/providers/types.ts");

const voice = {
  endpoint: "fal-ai/minimax/speech-2.8-turbo",
  voiceId: "hindi_female_1_v2",
  languageBoost: "Hindi" as const,
};
const KEY = "voices/samples/hindi_female_1_v2-hindi-1.mp3";

beforeEach(() => {
  fake.runFal.mockReset().mockResolvedValue({
    output: {
      audio: { url: "https://v3b.fal.media/files/abc_speech.mp3", content_type: "audio/mpeg" },
      duration_ms: 6234.4,
    },
    files: [],
    costUsd: null,
  });
  fake.uploadFromUrl.mockReset().mockImplementation(async (_url: string, key: string) => ({
    key,
    url: `https://cdn.example.com/${key}`,
    size: 100_000,
  }));
});

describe("synthesize", () => {
  it("asks MiniMax for the voice, speed and language, and saves the MP3 in R2", async () => {
    const speech = await synthesize("  नमस्ते! यह एक नमूना है।  ", voice, {
      storageKey: KEY,
      speed: 1.1,
    });

    expect(fake.runFal).toHaveBeenCalledWith("fal-ai/minimax/speech-2.8-turbo", {
      prompt: "नमस्ते! यह एक नमूना है।",
      voice_setting: { voice_id: "hindi_female_1_v2", speed: 1.1, english_normalization: false },
      language_boost: "Hindi",
      output_format: "url",
    });
    expect(fake.uploadFromUrl).toHaveBeenCalledWith(
      "https://v3b.fal.media/files/abc_speech.mp3",
      KEY,
      expect.objectContaining({ contentType: "audio/mpeg", aiGenerated: true }),
    );
    expect(speech).toEqual({
      key: KEY,
      url: `https://cdn.example.com/${KEY}`,
      durationMs: 6234,
      words: null, // MiniMax doesn't report word timestamps
      characters: 23,
    });
  });

  it("keeps the speed in range and reads numbers for English and Hinglish", async () => {
    await synthesize(
      "Only ₹599 today!",
      { ...voice, languageBoost: "auto" },
      { storageKey: KEY, speed: 3 },
    );
    expect(fake.runFal.mock.calls[0][1].voice_setting).toEqual({
      voice_id: "hindi_female_1_v2",
      speed: 1.15,
      english_normalization: true,
    });
  });

  it("refuses empty or too-long text before calling anything", async () => {
    await expect(synthesize("   ", voice, { storageKey: KEY })).rejects.toThrow("nothing to say");
    await expect(synthesize("a".repeat(5001), voice, { storageKey: KEY })).rejects.toThrow("5000");
    expect(fake.runFal).not.toHaveBeenCalled();
  });

  it("fails clearly on an unexpected answer", async () => {
    fake.runFal.mockResolvedValueOnce({ output: { audio: "hex…" }, files: [], costUsd: null });
    await expect(synthesize("Hello", voice, { storageKey: KEY })).rejects.toBeInstanceOf(
      ProviderError,
    );
    expect(fake.uploadFromUrl).not.toHaveBeenCalled();
  });
});
