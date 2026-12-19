import { describe, expect, it } from "vitest";
import { abPackHref, fileSlug, packCsv, packFiles, packName, type PackVariant } from "./ab-pack";

const variants: PackVariant[] = [
  {
    hookNumber: 1,
    hookText: "Dry skin?",
    language: "english",
    durationSeconds: 19.84,
    outputs: { "1:1": "r/ad-1x1-a.mp4", "9:16": "r/ad-9x16-a.mp4" },
  },
  {
    hookNumber: 3,
    hookText: '=HYPERLINK("x") "quoted"',
    language: "hindi",
    durationSeconds: null,
    outputs: { "9:16": "r/hook3-9x16.mp4", "4:5": "" },
  },
];

describe("A/B pack names", () => {
  it("makes safe, readable file names", () => {
    expect(fileSlug("Glow Serum 30ml!")).toBe("glow-serum-30ml");
    expect(fileSlug("Crème brûlée")).toBe("creme-brulee");
    expect(fileSlug("गुलाब जल")).toBe("ad");
    expect(fileSlug("a".repeat(60))).toHaveLength(40);
    expect(packName("Glow Serum")).toBe("glow-serum_ab-pack.zip");
    expect(abPackHref("p1")).toBe("/api/ads/p1/ab-pack");
  });

  it("lists every finished video per hook, in format order", () => {
    expect(packFiles("Glow Serum", variants).map((file) => [file.name, file.key])).toEqual([
      ["glow-serum_hook1_9x16.mp4", "r/ad-9x16-a.mp4"],
      ["glow-serum_hook1_1x1.mp4", "r/ad-1x1-a.mp4"],
      ["glow-serum_hook3_9x16.mp4", "r/hook3-9x16.mp4"],
    ]);
  });
});

describe("packCsv", () => {
  it("has a header and one quoted row per video, safe for spreadsheets", () => {
    const csv = packCsv("Glow Serum", packFiles("Glow Serum", variants));
    expect(csv.startsWith("﻿")).toBe(true);
    const lines = csv.slice(1).trimEnd().split("\r\n");
    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe(
      '"File name","Ad name","Hook","Hook text","Format","Placement","Language","Length (s)","AI-generated"',
    );
    expect(lines[1]).toBe(
      '"glow-serum_hook1_9x16.mp4","Glow Serum - Hook 1 - 9:16","1","Dry skin?","9:16","Reels, Shorts, Stories","english","19.8","yes"',
    );
    // a formula is shown as text, quotes are doubled, an unknown length stays empty
    expect(lines[3]).toContain(`"'=HYPERLINK(""x"") ""quoted"""`);
    expect(lines[3]).toContain('"hindi","","yes"');
  });
});

describe("translations in the pack", () => {
  it("names a translation after its hook and language", () => {
    const [file] = packFiles("Glow Serum", [
      {
        hookNumber: 1,
        translation: "Hindi",
        hookText: "रूखी त्वचा?",
        language: "hindi",
        durationSeconds: 21,
        outputs: { "9:16": "k/hi.mp4" },
      },
    ]);
    expect(file).toMatchObject({ name: "glow-serum_hook1-hindi_9x16.mp4", translation: "Hindi" });
    expect(packCsv("Glow Serum", [file!])).toContain('"Glow Serum - Hook 1 Hindi - 9:16"');
  });
});
