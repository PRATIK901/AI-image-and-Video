import { describe, expect, it } from "vitest";
import { captionCues, captionStyleOf, drawCaptions, type CaptionContext } from "./caption-styles";
import { estimateWordTimings } from "./captions";
import type { Measure } from "./fonts";
import { safeArea } from "./safe-zones";

// a stand-in for real font measuring: every letter is half the font size wide
const measure: Measure = (text, _face, size) => text.length * size * 0.5;
const ctx: CaptionContext = {
  size: { width: 1080, height: 1920 },
  fontId: "poppins",
  accent: "#FACC15",
  measure,
};
const words = estimateWordTimings("Is your skin dry? This light serum fixes it today.", 0, 4);
const dialogues = (lines: { layer?: number }[]) => lines.length;

describe("captionStyleOf", () => {
  it("knows the 5 styles and falls back to bold pop", () => {
    expect(captionStyleOf("karaoke")).toBe("karaoke");
    expect(captionStyleOf("disco")).toBe("bold-pop");
  });
});

describe("captionCues", () => {
  it("makes longer lines for minimal than for bold pop", () => {
    const bold = captionCues("bold-pop", words, ctx);
    const minimal = captionCues("minimal", words, ctx);
    expect(bold.every((cue) => cue.text.split(" ").length <= 3)).toBe(true);
    expect(minimal.length).toBeLessThan(bold.length);
  });
});

describe("drawCaptions", () => {
  const cues = captionCues("karaoke", words, ctx);

  it("bold pop: one line per word, the newest popping in, in capitals", () => {
    const { lines } = drawCaptions("bold-pop", captionCues("bold-pop", words, ctx), ctx);
    expect(dialogues(lines)).toBe(words.length);
    const second = lines[1];
    expect("markup" in second && second.markup).toBe(
      "IS {\\fscx55\\fscy55\\t(0,120,\\fscx100\\fscy100)}YOUR",
    );
  });

  it("karaoke: the word being said in the accent colour", () => {
    const { lines } = drawCaptions("karaoke", cues, ctx);
    const first = lines[0];
    expect("markup" in first && first.markup).toBe(
      "{\\1c&H15CCFA&}Is{\\1c&HFFFFFF&} your skin dry?",
    );
  });

  it("boxed: a rounded box behind each line, sized to the text", () => {
    const { lines } = drawCaptions("boxed", cues, ctx);
    const box = lines.find((line) => line.style === "Box")!;
    expect(box.layer).toBe(0);
    expect("markup" in box && box.markup).toMatch(/^\{\\p1\}m \d+ 0 l .* b .*\{\\p0\}$/);
    expect(lines.filter((line) => line.style === "Boxed")).toHaveLength(cues.length);
  });

  it("stays above the bottom safe zone (Reels buttons and text)", () => {
    const safe = safeArea(ctx.size);
    for (const style of ["bold-pop", "minimal", "karaoke", "boxed", "emoji"]) {
      for (const line of drawCaptions(style, cues, ctx).lines) {
        expect(line.pos!.y).toBeLessThanOrEqual(safe.bottom);
        expect(line.pos!.y).toBeGreaterThan(safe.top);
      }
    }
  });

  it("emoji: pictures above some lines, from the words said", () => {
    const { emojis } = drawCaptions("emoji", captionCues("emoji", words, ctx), ctx);
    expect(emojis.map((emoji) => emoji.file)).toEqual(["2728.png", "23f0.png"]); // ✨ skin, ⏰ today
    expect(emojis[0].y).toBeGreaterThan(safeArea(ctx.size).top);
  });

  it("shrinks, then wraps, a long edited line", () => {
    const long = [
      { text: "This is a much longer caption line that the user typed", start: 0, end: 2 },
    ];
    const { lines } = drawCaptions("minimal", long, ctx);
    const line = lines[0];
    expect("markup" in line && line.markup).toContain("\\N");
    expect(line.tags).toContain("\\fn");
  });

  it("uses Noto Sans Devanagari for Hindi when the brand font has no Hindi letters", () => {
    const hindi = [{ text: "क्या आपकी त्वचा", start: 0, end: 2 }];
    const { lines } = drawCaptions("minimal", hindi, { ...ctx, fontId: "montserrat" });
    expect(lines[0].tags).toContain("\\fnNoto Sans Devanagari");
    const own = drawCaptions("minimal", hindi, ctx).lines[0];
    expect(own.tags).toContain("\\fnPoppins"); // Poppins has Devanagari
  });

  it("skips emptied lines", () => {
    expect(drawCaptions("minimal", [{ text: " ", start: 0, end: 1 }], ctx).lines).toEqual([]);
  });
});
