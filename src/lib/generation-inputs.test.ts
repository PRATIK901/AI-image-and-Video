import { describe, expect, it } from "vitest";
import { avatarInput, brollInput, jobFile, jobSeconds } from "./generation-inputs";

describe("avatarInput", () => {
  it("sends the portrait (and the audio once it exists) to presenter models", () => {
    expect(avatarInput("fal-ai/kling-video/ai-avatar/v2/pro", { imageUrl: "i.png" })).toEqual({
      image_url: "i.png",
    });
    expect(avatarInput("fal-ai/flashtalk", { imageUrl: "i.png", audioUrl: "a.mp3" })).toEqual({
      image_url: "i.png",
      audio_url: "a.mp3",
    });
  });

  it("refuses models it doesn't know", () => {
    expect(() => avatarInput("fal-ai/some-new-avatar", { imageUrl: "i.png" })).toThrow(
      "No presenter input",
    );
  });
});

describe("brollInput", () => {
  it("sends Kling 3.0 its fields, without sound, 3–15 s", () => {
    expect(
      brollInput("fal-ai/kling-video/v3/standard/image-to-video", {
        imageUrl: "p.jpg",
        prompt: "Slow push-in",
        seconds: 5,
      }),
    ).toMatchObject({
      start_image_url: "p.jpg",
      prompt: "Slow push-in",
      duration: "5",
      generate_audio: false,
    });
    expect(
      brollInput("fal-ai/kling-video/v3/pro/image-to-video", {
        imageUrl: "p",
        prompt: "x",
        seconds: 40,
      }).duration,
    ).toBe("15");
    expect(() =>
      brollInput("bytedance/seedance-2.0/fast/image-to-video", {
        imageUrl: "p",
        prompt: "x",
        seconds: 5,
      }),
    ).toThrow("No B-roll input");
  });
});

describe("jobFile / jobSeconds", () => {
  it("reads the saved file and the length", () => {
    const voice = {
      files: [{ key: "k.mp3", url: "https://cdn/k.mp3" }],
      result: { duration_ms: 4200 },
    };
    expect(jobFile(voice)).toEqual({ key: "k.mp3", url: "https://cdn/k.mp3" });
    expect(jobSeconds(voice)).toBe(4.2);
    expect(jobSeconds({ result: { duration: 6.5 } })).toBe(6.5);
    expect(jobFile(null)).toBeNull();
    expect(jobSeconds({ files: [] })).toBeNull();
  });
});
