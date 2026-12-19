import { describe, expect, it } from "vitest";
import { coverRect, placeBox, wrapText } from "./creative-canvas";

describe("creative canvas layout", () => {
  it("covers the canvas and crops around the focus point", () => {
    // a square image on a 9:16 canvas: scaled to the height, cropped left / right
    const centre = coverRect(
      { width: 1000, height: 1000 },
      { width: 1080, height: 1920 },
      { x: 0.5, y: 0.5 },
    );
    expect(centre).toEqual({ x: -420, y: -0, w: 1920, h: 1920 });
    const left = coverRect(
      { width: 1000, height: 1000 },
      { width: 1080, height: 1920 },
      { x: 0, y: 0.5 },
    );
    expect(left.x).toBeCloseTo(0);
    const right = coverRect(
      { width: 1000, height: 1000 },
      { width: 1080, height: 1920 },
      { x: 2, y: 0.5 },
    );
    expect(right.x).toBe(-840);
  });

  it("wraps words to the width", () => {
    const measure = (text: string) => text.length * 10;
    expect(wrapText("Glow like never before", 100, measure)).toEqual([
      "Glow like",
      "never",
      "before",
    ]);
    expect(wrapText("Supercalifragilistic word", 100, measure)).toEqual([
      "Supercalifragilistic",
      "word",
    ]);
    expect(wrapText("Two\nlines", 1000, measure)).toEqual(["Two", "lines"]);
    expect(wrapText("   ", 100, measure)).toEqual([]);
  });

  it("keeps boxes inside the canvas", () => {
    expect(placeBox(540, 540, 200, 100, 1080, 1080)).toEqual({ x: 440, y: 490 });
    const margin = 1080 * 0.04;
    expect(placeBox(0, 0, 200, 100, 1080, 1080)).toEqual({ x: margin, y: margin });
    expect(placeBox(1080, 1080, 200, 100, 1080, 1080)).toEqual({
      x: 1080 - margin - 200,
      y: 1080 - margin - 100,
    });
  });
});
