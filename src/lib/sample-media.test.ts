import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { languageSamples, sampleAds } from "@config/samples";
import { showcaseItems } from "@config/showcase";

// The sample ads on the marketing pages point at files in /public: check they all exist,
// and that every showcase ad (played with sound) has a WebVTT captions file.
const publicFile = (path: string) => join(process.cwd(), "public", path);

describe("sample media files", () => {
  it("every showcase ad has its video, poster and WebVTT captions", () => {
    for (const item of showcaseItems) {
      for (const path of [item.video, item.poster, item.captions]) {
        expect(existsSync(publicFile(path)), path).toBe(true);
      }
      expect(readFileSync(publicFile(item.captions), "utf8").startsWith("WEBVTT")).toBe(true);
    }
  });

  it("every muted sample has its video and poster", () => {
    for (const { video, poster } of [...sampleAds, ...Object.values(languageSamples)]) {
      expect(existsSync(publicFile(video)), video).toBe(true);
      expect(existsSync(publicFile(poster)), poster).toBe(true);
    }
  });
});
