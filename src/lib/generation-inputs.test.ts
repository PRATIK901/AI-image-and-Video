import { describe, expect, it } from "vitest";
import {
  avatarInput,
  brollInput,
  frameInput,
  frameUrl,
  jobFile,
  jobSeconds,
  jobWords,
  lipsyncInput,
  readLipsyncManifest,
  safetyCheckInput,
  safetyEndpoints,
  safetyFlags,
  h3LipSyncEndpoint,
  presenterAudioMinSeconds,
  presenterBilledSeconds,
  transcriptInput,
} from "./generation-inputs";

describe("avatarInput", () => {
  it("sends the portrait (and the audio once it exists) to presenter models", () => {
    expect(avatarInput("fal-ai/kling-video/ai-avatar/v2/pro", { imageUrl: "i.png" })).toEqual({
      image_url: "i.png",
    });
    expect(
      avatarInput("fal-ai/kling-video/ai-avatar/v2/standard", {
        imageUrl: "i.png",
        audioUrl: "a.mp3",
      }),
    ).toEqual({ image_url: "i.png", audio_url: "a.mp3" });
  });

  it("sends the Standard presenter (H3 Max Lip Sync) at 480p, with at least 5 s of audio", () => {
    expect(avatarInput(h3LipSyncEndpoint, { imageUrl: "i.png", audioUrl: "a.mp3" })).toEqual({
      image_url: "i.png",
      audio_url: "a.mp3",
      resolution: "480P",
    });
    expect(presenterAudioMinSeconds(h3LipSyncEndpoint)).toBeGreaterThanOrEqual(5);
    expect(presenterAudioMinSeconds("fal-ai/kling-video/ai-avatar/v2/pro")).toBe(0);
    // what we pay: at least the padded length, 1.2× above 15 s (others: what is said)
    expect(presenterBilledSeconds(h3LipSyncEndpoint, 3)).toBe(5.5);
    expect(presenterBilledSeconds(h3LipSyncEndpoint, 12)).toBe(12);
    expect(presenterBilledSeconds(h3LipSyncEndpoint, 20)).toBe(24);
    expect(presenterBilledSeconds("fal-ai/kling-video/ai-avatar/v2/pro", 3)).toBe(3);
    // the deprecated model isn't sent any more
    expect(() => avatarInput("fal-ai/flashtalk", { imageUrl: "i.png" })).toThrow();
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

describe("transcriptInput / jobWords", () => {
  const scribe = "fal-ai/elevenlabs/speech-to-text/scribe-v2";

  it("asks Scribe for words only, in the ad's language (Hinglish: detected)", () => {
    expect(transcriptInput(scribe, { language: "english" })).toEqual({
      language_code: "eng",
      diarize: false,
      tag_audio_events: false,
    });
    expect(transcriptInput(scribe, { language: "hindi" })).toMatchObject({ language_code: "hin" });
    expect(transcriptInput(scribe, { language: "hinglish" })).not.toHaveProperty("language_code");
    expect(() => transcriptInput("fal-ai/whisper", { language: "english" })).toThrow();
  });

  it("reads the timed words of a finished transcript, skipping spaces and sounds", () => {
    const output = {
      files: [],
      result: {
        text: "Dry skin?",
        words: [
          { text: "Dry", start: 0.1, end: 0.4, type: "word" },
          { text: " ", start: 0.4, end: 0.5, type: "spacing" },
          { text: "(laughs)", start: 0.5, end: 0.9, type: "audio_event" },
          { text: "skin?", start: 0.5, end: 1, type: "word" },
        ],
      },
    };
    expect(jobWords(output)).toEqual([
      { text: "Dry", start: 0.1, end: 0.4 },
      { text: "skin?", start: 0.5, end: 1 },
    ]);
    expect(jobWords({ files: [], result: { words: [] } })).toBeNull();
    expect(jobWords(null)).toBeNull();
  });
});

describe("lip-sync", () => {
  it("sends the piece's video and audio (added once the worker cut them)", () => {
    const endpoint = "fal-ai/kling-video/lipsync/audio-to-video";
    expect(lipsyncInput(endpoint)).toEqual({});
    expect(
      lipsyncInput(endpoint, { videoUrl: "https://cdn/v.mp4", audioUrl: "https://cdn/a.m4a" }),
    ).toEqual({
      video_url: "https://cdn/v.mp4",
      audio_url: "https://cdn/a.m4a",
    });
    expect(() => lipsyncInput("fal-ai/other")).toThrow(/No lip-sync input/);
  });

  it("reads back the worker's list of pieces, or refuses a broken one", () => {
    const manifest = {
      version: 1,
      parts: [{ part: "hook", pieces: [{ video: "k/h-1.mp4", audio: "k/h-1.m4a", seconds: 4 }] }],
    };
    expect(readLipsyncManifest(manifest)).toEqual(manifest);
    expect(readLipsyncManifest({ version: 2, parts: [] })).toBeNull();
    expect(readLipsyncManifest({ version: 1, parts: [{ part: "hook", pieces: [] }] })).toBeNull();
    expect(readLipsyncManifest(null)).toBeNull();
  });
});

describe("output safety inputs", () => {
  it("sends up to 10 images to the NSFW checker and reads one flag per image", () => {
    expect(safetyCheckInput(safetyEndpoints.nsfw, ["https://a/1.png"])).toEqual({
      image_urls: ["https://a/1.png"],
    });
    expect(() => safetyCheckInput(safetyEndpoints.nsfw, [])).toThrow(RangeError);
    expect(() => safetyCheckInput(safetyEndpoints.nsfw, Array(11).fill("https://a"))).toThrow(
      RangeError,
    );
    expect(() => safetyCheckInput("fal-ai/other", ["https://a"])).toThrow();
    expect(safetyFlags({ has_nsfw_concepts: [false, true] }, 2)).toEqual([false, true]);
    expect(safetyFlags({ has_nsfw_concepts: [false] }, 2)).toBeNull();
    expect(safetyFlags({}, 1)).toBeNull();
  });

  it("asks for a video's middle frame and reads its link", () => {
    expect(frameInput(safetyEndpoints.frame, "https://a/v.mp4")).toEqual({
      video_url: "https://a/v.mp4",
      frame_type: "middle",
    });
    expect(frameUrl({ images: [{ url: "https://fal/frame.jpg" }] })).toBe("https://fal/frame.jpg");
    expect(frameUrl({ images: [] })).toBeNull();
    expect(frameUrl({ images: [{ url: "javascript:x" }] })).toBeNull();
  });
});
