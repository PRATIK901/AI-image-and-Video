import { describe, expect, it } from "vitest";
import {
  alignWords,
  assColor,
  assInlineColor,
  assText,
  assTime,
  buildAss,
  estimateWordTimings,
  groupCues,
  roundedBox,
  wordsOf,
} from "./captions";

const fitsIn = (letters: number) => (text: string) => text.length <= letters;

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

describe("alignWords", () => {
  it("takes the heard times for matching words and shares out the rest", () => {
    const heard = [
      { text: "Dry", start: 0.3, end: 0.6 },
      { text: "skin?", start: 0.7, end: 1.2 },
      { text: "try", start: 1.6, end: 1.8 },
      { text: "serum", start: 2.3, end: 2.9 },
    ];
    // "this" wasn't heard: it fits between "Try" and "serum"
    const words = alignWords("Dry skin? Try this serum.", heard, 10, 4);
    expect(words.map((word) => word.text)).toEqual(["Dry", "skin?", "Try", "this", "serum."]);
    expect(words[0]).toEqual({ text: "Dry", start: 10.3, end: 10.6 });
    expect(words[2]).toEqual({ text: "Try", start: 11.6, end: 11.8 });
    expect(words[3].start).toBeGreaterThanOrEqual(11.8);
    expect(words[3].end).toBeLessThanOrEqual(12.3);
    expect(words[4]).toEqual({ text: "serum.", start: 12.3, end: 12.9 });
  });

  it("keeps the script's spelling and order when the transcript differs", () => {
    // Hinglish script, transcript in Devanagari: nothing matches → spread over the speech
    const heard = [
      { text: "ये", start: 0.4, end: 0.6 },
      { text: "सीरम", start: 0.7, end: 1.6 },
    ];
    const words = alignWords("Yeh serum", heard, 0, 3);
    expect(words.map((word) => word.text)).toEqual(["Yeh", "serum"]);
    expect(words[0].start).toBe(0.4);
    expect(words[1].end).toBeCloseTo(1.6, 2);
  });

  it("estimates without a transcript", () => {
    expect(alignWords("Dry skin?", [], 0, 2)).toEqual(estimateWordTimings("Dry skin?", 0, 2));
  });
});

describe("groupCues", () => {
  it("makes short lines and starts a new one after a sentence", () => {
    const cues = groupCues(
      estimateWordTimings("Dry skin? Try this light serum every single day.", 0, 5),
      { maxWords: 3, fits: fitsIn(16) },
    );
    expect(cues.map((cue) => cue.text)).toEqual([
      "Dry skin?",
      "Try this light",
      "serum every",
      "single day.",
    ]);
    expect(cues[0].words?.map((word) => word.text)).toEqual(["Dry", "skin?"]);
    // each line stays until the next one starts (no flicker)
    expect(cues[0].end).toBe(cues[1].start);
  });

  it("splits by width, and spreads an edited line's words over its time", () => {
    const words = estimateWordTimings("one two three four", 0, 2);
    expect(groupCues(words, { maxWords: 9, fits: fitsIn(9) }).map((cue) => cue.text)).toEqual([
      "one two",
      "three",
      "four",
    ]);
    const spread = wordsOf({ text: "New text here", start: 1, end: 2.5 });
    expect(spread.map((word) => word.text)).toEqual(["New", "text", "here"]);
    expect(spread[0].start).toBe(1);
    expect(spread[2].end).toBeCloseTo(2.5, 2);
  });
});

describe("ASS helpers", () => {
  it("writes colours, times and safe text", () => {
    expect(assColor("#7C3AED")).toBe("&H00ED3A7C");
    expect(assColor("#fff", 255)).toBe("&HFFFFFFFF");
    expect(assInlineColor("#FACC15")).toBe("&H15CCFA&");
    expect(() => assColor("red")).toThrow("Not a colour");
    expect(assTime(3725.456)).toBe("1:02:05.46");
    expect(assText("Use {\\b1}code\\N now\n")).toBe("Use (＼b1)code＼N now");
    expect(assText("Glow ✨ up 👍🏽 🇮🇳")).toBe("Glow up");
  });

  it("builds a file with its size, styles and lines", () => {
    const ass = buildAss(
      1080,
      1920,
      [
        {
          name: "Caption",
          font: "Noto Sans",
          size: 78,
          color: "#FFFFFF",
          outline: 7,
          alignment: 2,
        },
      ],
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
      "Dialogue: 0,0:00:00.50,0:00:01.25,Caption,,0,0,0,,{\\an5\\pos(540,900)\\fad(200,120)}Hello",
    );
  });
});

describe("roundedBox", () => {
  it("draws a closed rounded rectangle of the given size", () => {
    const path = roundedBox(200, 80, 30);
    expect(path.startsWith("m 30 0 l 170 0 b")).toBe(true);
    expect(path).toContain("200 50");
    expect(path.endsWith("30 0")).toBe(true);
    // the radius never exceeds half the height
    expect(roundedBox(200, 40, 90).startsWith("m 20 0")).toBe(true);
  });
});
