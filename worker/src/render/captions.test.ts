import { describe, expect, it } from "vitest";
import { assColor, assText, assTime, buildAss, estimateWordTimings, groupCues } from "./captions";

describe("estimateWordTimings", () => {
  it("shares the voice's length between the words, in order, inside the segment", () => {
    const words = estimateWordTimings("Dry skin? Try this serum today.", 3, 4);
    expect(words.map((word) => word.text)).toEqual([
      "Dry",
      "skin?",
      "Try",
      "this",
      "serum",
      "today.",
    ]);
    expect(words[0].start).toBeGreaterThanOrEqual(3);
    expect(words.at(-1)!.end).toBeLessThanOrEqual(7);
    for (let i = 1; i < words.length; i++) expect(words[i].start).toBeCloseTo(words[i - 1].end, 2);
    // longer words and sentence ends get more time
    const length = (i: number) => words[i].end - words[i].start;
    expect(length(4)).toBeGreaterThan(length(2));
    expect(length(1)).toBeGreaterThan(length(0));
  });

  it("works for Hindi and returns nothing for empty text", () => {
    expect(estimateWordTimings("क्या आपकी त्वचा रूखी है?", 0, 2)).toHaveLength(5);
    expect(estimateWordTimings("  ", 0, 2)).toEqual([]);
  });
});

describe("groupCues", () => {
  it("makes short lines and starts a new one after a sentence", () => {
    const cues = groupCues(
      estimateWordTimings("Dry skin? Try this light serum every single day.", 0, 5),
    );
    expect(cues.map((cue) => cue.text)).toEqual([
      "Dry skin?",
      "Try this light",
      "serum every",
      "single day.",
    ]);
    expect(cues[0].start).toBeLessThan(cues[1].start);
  });
});

describe("ASS helpers", () => {
  it("writes colours, times and safe text", () => {
    expect(assColor("#7C3AED")).toBe("&H00ED3A7C");
    expect(assColor("#fff", 255)).toBe("&HFFFFFFFF");
    expect(() => assColor("red")).toThrow("Not a colour");
    expect(assTime(3725.456)).toBe("1:02:05.46");
    expect(assText("Use {\\b1}code\\N now\n")).toBe("Use (＼b1)code＼N now");
  });

  it("builds a file with its size, styles and lines", () => {
    const ass = buildAss(
      1080,
      1920,
      [{ name: "Caption", size: 78, color: "#FFFFFF", outline: 7, alignment: 2 }],
      [
        {
          style: "Caption",
          start: 0.5,
          end: 1.25,
          text: "Hello",
          pos: { x: 540, y: 900 },
          fadeMs: 200,
        },
      ],
    );
    expect(ass).toContain("PlayResX: 1080");
    expect(ass).toContain("PlayResY: 1920");
    expect(ass).toContain("Style: Caption,Noto Sans,78,&H00FFFFFF");
    expect(ass).toContain(
      "Dialogue: 0,0:00:00.50,0:00:01.25,Caption,,0,0,0,,{\\an5\\pos(540,900)\\fad(200,0)}Hello",
    );
  });
});
