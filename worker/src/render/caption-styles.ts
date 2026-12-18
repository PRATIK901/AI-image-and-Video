import { captionStyles, type CaptionStyleId } from "@config/ad-style";
import { captionHighlight } from "@/lib/brand-kit";
import {
  assInlineColor,
  assText,
  groupCues,
  roundedBox,
  wordsOf,
  type AssLine,
  type AssStyle,
  type Cue,
  type Word,
} from "./captions";
import { emojiFile, pickEmojis } from "./emoji";
import { faceFor, type FontFace, type Measure } from "./fonts";
import { safeArea, type Size } from "./safe-zones";

// The 5 caption styles of the wizard (config/ad-style.ts), drawn inside the safe zone (above
// the Reels buttons and text). Pure; tested in caption-styles.test.ts.
//
//   bold-pop  big bold words that appear one by one, each popping in (scale-in)
//   minimal   smaller clean lines, gentle fade
//   karaoke   the whole line, the word being said in the brand's accent colour
//   boxed     white text on a dark rounded box (the box is measured to fit the text)
//   emoji     bold lines popping in, with a fitting emoji above some of them (pictures)
//
// Lines are made to fit the screen. Lines the user edited can be longer: they shrink a little,
// then wrap onto two lines.

export type CaptionContext = {
  size: Size;
  /** The brand kit's caption font (config/brand-kit.ts), or null for the default. */
  fontId: string | null;
  /** The brand kit's accent colour (karaoke highlight). */
  accent: string;
  measure: Measure;
};

/** An emoji picture over the video: file in assets/emoji, top-left corner, square size. */
export type EmojiOverlay = {
  file: string;
  start: number;
  end: number;
  x: number;
  y: number;
  size: number;
};

type Look = {
  /** Font size as a share of the video's width. */
  size: number;
  maxWords: number;
  /** Latin letters in capitals (Hindi has none). */
  upper: boolean;
};

const looks: Record<CaptionStyleId, Look> = {
  "bold-pop": { size: 0.085, maxWords: 3, upper: true },
  minimal: { size: 0.05, maxWords: 6, upper: false },
  karaoke: { size: 0.068, maxWords: 4, upper: false },
  boxed: { size: 0.058, maxWords: 4, upper: false },
  emoji: { size: 0.078, maxWords: 3, upper: true },
};

/** A known style id, else the default (bold pop). */
export const captionStyleOf = (style: string): CaptionStyleId =>
  captionStyles.find((item) => item.id === style)?.id ?? "bold-pop";

const WHITE = "#FFFFFF";

function frame(style: CaptionStyleId, ctx: CaptionContext) {
  const { width, height } = ctx.size;
  const look = looks[style];
  const safe = safeArea(ctx.size);
  const fontSize = Math.round(width * look.size);
  const box = { padX: Math.round(fontSize * 0.45), padY: Math.round(fontSize * 0.22) };
  const maxWidth = safe.width - (style === "boxed" ? box.padX * 2 : 0);
  // the bottom of the captions: just above the safe zone's bottom edge
  const bottom = safe.bottom - Math.round(height * 0.015);
  const display = (text: string) => (look.upper ? text.toLocaleUpperCase("en-IN") : text);
  return { look, safe, fontSize, box, maxWidth, bottom, display, centerX: width / 2 };
}

/** Words → caption lines that fit this style on screen. */
export function captionCues(style: string, words: Word[], ctx: CaptionContext): Cue[] {
  const id = captionStyleOf(style);
  const f = frame(id, ctx);
  return groupCues(words, {
    maxWords: f.look.maxWords,
    fits: (text) => {
      const shown = f.display(text);
      return ctx.measure(shown, faceFor(ctx.fontId, shown), f.fontSize) <= f.maxWidth;
    },
  });
}

type Layout = {
  face: FontFace;
  /** Each word, as shown, and whether a line break comes before it. */
  words: { text: string; breakBefore: boolean }[];
  /** 1 = full size; less when a long (edited) line had to shrink. */
  scale: number;
  width: number;
  height: number;
};

/** Fits one caption line: as is, a little smaller, or on two lines. */
function layoutOf(text: string, f: ReturnType<typeof frame>, ctx: CaptionContext): Layout {
  const shown = f.display(text).split(/\s+/).filter(Boolean);
  const face = faceFor(ctx.fontId, shown.join(" "));
  const measure = (words: string[]) => ctx.measure(words.join(" "), face, f.fontSize);
  const full = measure(shown);
  const plain = shown.map((word) => ({ text: word, breakBefore: false }));
  if (full <= f.maxWidth) {
    return { face, words: plain, scale: 1, width: full, height: f.fontSize };
  }
  if (full * 0.8 <= f.maxWidth || shown.length < 2) {
    const scale = f.maxWidth / full;
    return { face, words: plain, scale, width: f.maxWidth, height: f.fontSize * scale };
  }
  // two lines, split where the longer one is shortest
  let best = { at: 1, width: Infinity };
  for (let at = 1; at < shown.length; at++) {
    const width = Math.max(measure(shown.slice(0, at)), measure(shown.slice(at)));
    if (width < best.width) best = { at, width };
  }
  const scale = Math.min(1, f.maxWidth / best.width);
  return {
    face,
    words: shown.map((word, index) => ({ text: word, breakBefore: index === best.at })),
    scale,
    width: best.width * scale,
    height: f.fontSize * scale * 2,
  };
}

/** The words as ASS text, with their line break; `wrap` can add tags around a word. */
const joinWords = (
  words: { text: string; breakBefore: boolean }[],
  wrap: (text: string, index: number) => string = (text) => text,
) =>
  words
    .map((word, index) => {
      const text = wrap(assText(word.text), index);
      return index === 0 ? text : `${word.breakBefore ? "\\N" : " "}${text}`;
    })
    .join("");

const percent = (scale: number) => Math.round(scale * 100);
const fontTags = (face: FontFace, scale: number) =>
  `\\fn${face.family}\\b${face.bold ? 1 : 0}${scale < 1 ? `\\fscx${percent(scale)}\\fscy${percent(scale)}` : ""}`;
/** Grows from `from` to the line's size in 120 ms. */
const popIn = (scale: number, from: number) =>
  `\\fscx${percent(scale * from)}\\fscy${percent(scale * from)}\\t(0,120,\\fscx${percent(scale)}\\fscy${percent(scale)})`;

/**
 * The caption layer of one style: ASS styles + lines, and emoji pictures to lay over the
 * video (Emoji style only).
 */
export function drawCaptions(style: string, cues: Cue[], ctx: CaptionContext) {
  const id = captionStyleOf(style);
  const f = frame(id, ctx);
  const { width } = ctx.size;
  const base = faceFor(ctx.fontId, "");
  const lines: AssLine[] = [];
  const emojis: EmojiOverlay[] = [];

  const styles: AssStyle[] = [
    {
      name: "Caption",
      font: base.family,
      bold: base.bold,
      size: f.fontSize,
      color: WHITE,
      outline: id === "minimal" ? width * 0.0035 : width * 0.008,
      shadow: id === "minimal" ? width * 0.002 : width * 0.004,
      shadowAlpha: 110,
      alignment: 2,
    },
    {
      name: "Boxed",
      font: base.family,
      bold: base.bold,
      size: f.fontSize,
      color: WHITE,
      outline: 0,
      alignment: 2,
    },
    // the rounded box behind "boxed" captions: a drawing in this colour
    {
      name: "Box",
      font: base.family,
      size: 10,
      color: "#0B0B0F",
      alpha: 56,
      outline: 0,
      alignment: 2,
    },
  ];
  const accent = assInlineColor(captionHighlight(ctx.accent).background);
  const white = assInlineColor(WHITE);
  const emojiOf = id === "emoji" ? pickEmojis(cues) : [];

  cues.forEach((cue, cueIndex) => {
    if (!cue.text.trim() || cue.end <= cue.start) return;
    const layout = layoutOf(cue.text, f, ctx);
    const pos = { x: f.centerX, y: f.bottom };
    const tags = fontTags(layout.face, layout.scale);
    const timed = wordsOf(cue);
    // the line's words with their times (edited lines: shared out over the line's time)
    const shown = layout.words.map((word, index) => ({
      ...word,
      start: timed[index]?.start ?? cue.start,
    }));

    if (id === "bold-pop") {
      // the words appear one by one; the newest pops in
      shown.forEach((word, index) => {
        const end = index + 1 < shown.length ? shown[index + 1].start : cue.end;
        const start = index === 0 ? cue.start : word.start;
        if (end <= start) return;
        const before = shown.slice(0, index);
        const markup = `${before.length > 0 ? `${joinWords(before)}${word.breakBefore ? "\\N" : " "}` : ""}{${popIn(layout.scale, 0.55)}}${assText(word.text)}`;
        lines.push({ style: "Caption", start, end, pos, align: 2, tags, markup, layer: 1 });
      });
    } else if (id === "karaoke") {
      // the whole line; the word being said in the accent colour
      shown.forEach((word, index) => {
        const start = index === 0 ? cue.start : word.start;
        const end = index + 1 < shown.length ? shown[index + 1].start : cue.end;
        if (end <= start) return;
        const markup = joinWords(shown, (text, at) =>
          at === index ? `{\\1c${accent}}${text}{\\1c${white}}` : text,
        );
        lines.push({ style: "Caption", start, end, pos, align: 2, tags, markup, layer: 1 });
      });
    } else if (id === "boxed") {
      const boxWidth = layout.width + f.box.padX * 2;
      const boxHeight = layout.height + f.box.padY * 2;
      lines.push({
        style: "Box",
        start: cue.start,
        end: cue.end,
        pos: { x: f.centerX, y: f.bottom },
        align: 2,
        fadeMs: 100,
        tags: "\\bord0\\shad0",
        markup: `{\\p1}${roundedBox(boxWidth, boxHeight, Math.min(boxHeight / 2, f.fontSize * 0.42))}{\\p0}`,
        layer: 0,
      });
      lines.push({
        style: "Boxed",
        start: cue.start,
        end: cue.end,
        pos: { x: f.centerX, y: f.bottom - f.box.padY },
        align: 2,
        fadeMs: 100,
        tags,
        markup: joinWords(layout.words),
        layer: 1,
      });
    } else {
      // minimal (fade) and emoji (pop-in)
      lines.push({
        style: "Caption",
        start: cue.start,
        end: cue.end,
        pos,
        align: 2,
        fadeMs: id === "minimal" ? 120 : undefined,
        tags: id === "emoji" ? `${tags}${popIn(layout.scale, 0.8)}` : tags,
        markup: joinWords(layout.words),
        layer: 1,
      });
      const emoji = emojiOf[cueIndex];
      if (emoji) {
        const size = Math.round(width * 0.13);
        emojis.push({
          file: emojiFile(emoji),
          start: cue.start,
          end: cue.end,
          x: Math.round(f.centerX - size / 2),
          y: Math.round(f.bottom - layout.height - size - f.fontSize * 0.25),
          size,
        });
      }
    }
  });

  return { styles, lines, emojis };
}
