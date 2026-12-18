import { describe, expect, it } from "vitest";
import { contrastRatio, extractPalette, luminance, readableOn } from "./palette";

/** RGBA bytes: `count` pixels of each colour. */
function pixels(...parts: [rgba: [number, number, number, number], count: number][]) {
  return Uint8ClampedArray.from(parts.flatMap(([rgba, count]) => Array(count).fill(rgba).flat()));
}

const ORANGE: [number, number, number, number] = [255, 90, 31, 255];
const TEAL: [number, number, number, number] = [6, 182, 212, 255];
const BLACK: [number, number, number, number] = [10, 10, 10, 255];
const WHITE: [number, number, number, number] = [255, 255, 255, 255];
const CLEAR: [number, number, number, number] = [255, 0, 0, 0];

describe("extractPalette", () => {
  it("finds the logo's colours, most used first", () => {
    expect(extractPalette(pixels([TEAL, 300], [ORANGE, 500]))).toEqual(["#FF5A1F", "#06B6D4"]);
  });

  it("skips transparent pixels and a white background", () => {
    expect(extractPalette(pixels([CLEAR, 5000], [WHITE, 5000], [ORANGE, 100]))).toEqual([
      "#FF5A1F",
    ]);
  });

  it("puts colourful colours before black text, even if black is used more", () => {
    expect(extractPalette(pixels([BLACK, 900], [ORANGE, 100]))).toEqual(["#FF5A1F", "#0A0A0A"]);
  });

  it("merges colours that look almost the same and ignores specks", () => {
    const nearlyOrange: [number, number, number, number] = [250, 95, 40, 255];
    const speck: [number, number, number, number] = [0, 255, 0, 255];
    const palette = extractPalette(pixels([ORANGE, 500], [nearlyOrange, 400], [speck, 2]));
    expect(palette).toHaveLength(1);
  });

  it("returns at most `maxColors`, and nothing for an empty image", () => {
    const many = pixels(
      [[255, 0, 0, 255], 10],
      [[0, 255, 0, 255], 10],
      [[0, 0, 255, 255], 10],
      [[255, 255, 0, 255], 10],
    );
    expect(extractPalette(many, 2)).toHaveLength(2);
    expect(extractPalette(pixels([CLEAR, 10]))).toEqual([]);
  });
});

describe("contrast helpers", () => {
  it("measures luminance and contrast like WCAG", () => {
    expect(luminance("#FFFFFF")).toBeCloseTo(1);
    expect(luminance("#000000")).toBe(0);
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21);
    expect(contrastRatio("#777777", "#777777")).toBe(1);
  });

  it("picks the readable text colour", () => {
    expect(readableOn("#FACC15", "#FFFFFF", "#000000")).toBe("#000000");
    expect(readableOn("#1E1B4B", "#FFFFFF", "#000000")).toBe("#FFFFFF");
  });
});
