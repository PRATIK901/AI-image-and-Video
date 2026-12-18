import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { emojiFile, emojiFor, emojiRules, pickEmojis } from "./emoji";
import { createMeasure, faceFor, fontFiles, notoSans } from "./fonts";
import { safeArea } from "./safe-zones";

// The bundled files (worker/assets) and the helpers that use them.
const assets = join(import.meta.dirname, "../../assets");

describe("bundled fonts", () => {
  it("has every font file, and measures like libass (font size = full height)", () => {
    for (const file of fontFiles) expect(existsSync(join(assets, "fonts", file)), file).toBe(true);
    const measure = createMeasure(join(assets, "fonts"));
    const short = measure("Hi", notoSans, 100);
    const long = measure("Hi there", notoSans, 100);
    expect(short).toBeGreaterThan(50);
    expect(long).toBeGreaterThan(short * 2);
    expect(measure("क्या", faceFor(null, "क्या"), 100)).toBeGreaterThan(0);
  });

  it("picks the brand font, or a Hindi font for Hindi text", () => {
    expect(faceFor("anton", "Hello")).toMatchObject({ family: "Anton", bold: false });
    expect(faceFor("anton", "नमस्ते").family).toBe("Noto Sans Devanagari");
    expect(faceFor("hind", "नमस्ते").family).toBe("Hind");
    expect(faceFor("unknown", "Hello").family).toBe("Noto Sans");
  });
});

describe("emoji", () => {
  it("has a picture for every emoji", () => {
    for (const { emoji } of emojiRules) {
      expect(existsSync(join(assets, "emoji", emojiFile(emoji))), emoji).toBe(true);
    }
    expect(emojiFile("☀️")).toBe("2600.png");
  });

  it("finds an emoji from the words (English, Hinglish, Hindi), whole words or starts", () => {
    expect(emojiFor("Glowing skin")).toBe("✨");
    expect(emojiFor("Our new range")).toBeNull(); // "rang*" is Hindi only
    expect(emojiFor("Diwali offer")).toBe("🪔"); // festivals come first
    expect(emojiFor("50% off, use code GLOW")).toBe("✨");
    expect(emojiFor("आज ही ऑर्डर करें")).toBe("🛒");
    expect(emojiFor("Bas ek drop")).toBeNull();
  });

  it("adds them now and then: never on two lines in a row or too close", () => {
    const cues = [
      { text: "Glowing skin", start: 0 },
      { text: "fast delivery", start: 1 },
      { text: "so tasty", start: 2 },
      { text: "order today", start: 5 },
      { text: "order now", start: 9 },
    ];
    expect(pickEmojis(cues)).toEqual(["✨", null, null, "🛒", null]);
  });
});

describe("safeArea", () => {
  it("keeps the Reels areas free in 9:16 and small margins in feed formats", () => {
    expect(safeArea({ width: 1080, height: 1920 })).toMatchObject({
      top: 269,
      bottom: 1248,
      left: 65,
      right: 1015,
    });
    expect(safeArea({ width: 1080, height: 1350 })).toMatchObject({ top: 81, bottom: 1215 });
  });
});
