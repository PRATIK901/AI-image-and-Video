import type { CaptionCue, CaptionWord } from "@/lib/generation-inputs";

// Caption timing and the ASS subtitle file that FFmpeg draws with libass (which shapes Hindi /
// Devanagari correctly). Pure; tested in captions.test.ts.
//
// Word times come from the speech-to-text step (the app's "words" jobs, fal Scribe): the
// script's own words are matched to the words heard, so captions keep our spelling with the
// real timing. Without a transcript (that step failed or was off), times are ESTIMATED from
// the voice-over's length: longer words and sentence ends get more time.

export type Word = CaptionWord;
export type Cue = CaptionCue;

const LETTERS = /[\p{L}\p{N}]/gu;
const SENTENCE_END = /[.!?।]["'”’)]*$/;

function weightOf(word: string) {
  const letters = word.match(LETTERS)?.length ?? 0;
  let weight = Math.max(1, letters) + 1.5;
  if (SENTENCE_END.test(word))
    weight += 3; // end of a sentence (। = Hindi full stop)
  else if (/[,;:–—]["'”’)]*$/.test(word)) weight += 1.5;
  return weight;
}

/** Estimated start / end of each word of `text`, said from `start` for `duration` seconds. */
export function estimateWordTimings(text: string, start: number, duration: number): Word[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0 || duration <= 0) return [];
  const lead = Math.min(0.08, duration * 0.05);
  const usable = Math.max(0.1, duration - lead - Math.min(0.2, duration * 0.08));
  return spread(words, start + lead, start + lead + usable);
}

/** Shares [from, to] between words by their length (no lead-in, no tail). */
function spread(words: string[], from: number, to: number): Word[] {
  const span = Math.max(0.05 * words.length, to - from);
  const weights = words.map(weightOf);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let at = from;
  return words.map((word, index) => {
    const length = (span * weights[index]) / total;
    const timed = { text: word, start: round(at), end: round(at + length) };
    at += length;
    return timed;
  });
}

const normal = (word: string) =>
  word
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]/gu, "");

/**
 * The script's words of one part (`text`, said from `start`), timed by what was heard
 * (`heard`: the transcript's words, times from the start of that part's audio). Words found
 * in the transcript take its times; the others are shared out between their neighbours. With
 * no usable transcript the times are estimated over `duration`.
 */
export function alignWords(text: string, heard: Word[], start: number, duration: number): Word[] {
  const script = text.split(/\s+/).filter(Boolean);
  const said = heard.filter((word) => normal(word.text) && word.end >= word.start);
  if (said.length === 0) return estimateWordTimings(text, start, duration);

  // longest common sequence of words (script ↔ heard)
  const a = script.map(normal);
  const b = said.map((word) => normal(word.text));
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] =
        a[i] && a[i] === b[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const matched = new Map<number, Word>();
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] && a[i] === b[j]) {
      matched.set(i, said[j]);
      i++;
      j++;
    } else if (table[i + 1][j] >= table[i][j + 1]) i++;
    else j++;
  }

  // speaking starts / ends where the transcript says (not at the file's silent edges)
  const first = start + said[0].start;
  const last = Math.min(start + duration, start + said[said.length - 1].end);
  const result: Word[] = [];
  let pending: string[] = [];
  let from = first;
  const flush = (to: number) => {
    if (pending.length > 0) result.push(...spread(pending, from, Math.max(from, to)));
    pending = [];
  };
  script.forEach((word, index) => {
    const hit = matched.get(index);
    if (!hit) {
      pending.push(word);
      return;
    }
    flush(start + hit.start);
    const begin = Math.max(start + hit.start, result.at(-1)?.end ?? first);
    const end = Math.max(begin + 0.05, start + hit.end);
    result.push({ text: word, start: round(begin), end: round(end) });
    from = end;
  });
  flush(Math.max(from, last));
  return result;
}

/**
 * Words → caption lines: a new line when it would have more than `maxWords` words or no
 * longer `fits` on screen, and after the end of a sentence. Each line stays up until the next
 * one starts when the pause between them is short (no flicker).
 */
export function groupCues(
  words: Word[],
  limits: { maxWords: number; fits: (text: string) => boolean },
): Cue[] {
  const cues: Cue[] = [];
  let current: Word[] = [];
  const flush = () => {
    if (current.length === 0) return;
    cues.push({
      text: current.map((word) => word.text).join(" "),
      start: current[0].start,
      end: current[current.length - 1].end,
      words: current,
    });
    current = [];
  };
  for (const word of words) {
    const candidate = [...current, word].map((item) => item.text).join(" ");
    if (current.length >= limits.maxWords || (current.length > 0 && !limits.fits(candidate))) {
      flush();
    }
    current.push(word);
    if (SENTENCE_END.test(word.text)) flush();
  }
  flush();
  return cues.map((cue, index) => {
    const next = cues[index + 1];
    const end = next && next.start - cue.end < 0.6 ? next.start : cue.end + 0.25;
    return { ...cue, end: round(end) };
  });
}

/** The words of a caption line: its own (timed), else shared out over the line's time. */
export const wordsOf = (cue: Cue): Word[] =>
  cue.words && cue.words.length > 0
    ? cue.words
    : spread(cue.text.split(/\s+/).filter(Boolean), cue.start, cue.end);

// ---------- ASS file ----------

/** "#RRGGBB" → ASS colour "&HAABBGGRR" (alpha 00 = solid, FF = invisible). */
export function assColor(hex: string, alpha = 0) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? [...clean].map((c) => c + c).join("") : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) throw new Error(`Not a colour: ${hex}`);
  const [r, g, b] = [full.slice(0, 2), full.slice(2, 4), full.slice(4, 6)];
  const a = Math.round(Math.min(255, Math.max(0, alpha)))
    .toString(16)
    .padStart(2, "0");
  return `&H${a}${b}${g}${r}`.toUpperCase();
}

/** Inline colour for a \1c tag: "#RRGGBB" → "&HBBGGRR&". */
export const assInlineColor = (hex: string) => `&H${assColor(hex).slice(4)}&`;

/** "12.3456" → "0:00:12.35" */
export function assTime(seconds: number) {
  const cs = Math.max(0, Math.round(seconds * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const rest = cs % 100;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(rest).padStart(2, "0")}`;
}

/**
 * User text is drawn as text: no ASS override tags, no line breaks, no emoji (libass can't
 * draw colour emoji; the Emoji style adds pictures instead).
 */
export const assText = (text: string) =>
  text
    .replace(/\\/g, "＼")
    .replace(/[{}]/g, (c) => (c === "{" ? "(" : ")"))
    .replace(
      /[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d\ufe0f\u20e3]/gu,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();

export type AssStyle = {
  name: string;
  font: string;
  size: number;
  color: string; // "#RRGGBB"
  alpha?: number;
  bold?: boolean;
  outline: number;
  outlineColor?: string;
  shadow?: number;
  /** Shadow transparency, 0 (solid) – 255 (invisible). */
  shadowAlpha?: number;
  /** 1 = outline + shadow, 3 = solid box behind the text (in the outline colour). */
  borderStyle?: 1 | 3;
  /** Numpad position: 2 = bottom centre, 5 = middle, 8 = top centre, 9 = top right. */
  alignment: number;
  marginX?: number;
  marginV?: number;
};

export type AssLine = {
  style: string;
  start: number;
  end: number;
  layer?: number;
  /** Anchor point; `align` (numpad) says which point of the text sits there (default 5). */
  pos?: { x: number; y: number };
  align?: number;
  fadeMs?: number;
  /** Extra override tags for the whole line, e.g. "\\fscx90\\fscy90". */
  tags?: string;
} & ({ text: string } | { markup: string });

export function buildAss(width: number, height: number, styles: AssStyle[], lines: AssLine[]) {
  const style = (s: AssStyle) => {
    const outlineColor = assColor(
      s.outlineColor ?? "#000000",
      s.borderStyle === 3 ? (s.alpha ?? 0) : 0,
    );
    return [
      `Style: ${s.name}`,
      s.font,
      Math.round(s.size),
      assColor(s.color, s.alpha ?? 0),
      assColor(s.color, s.alpha ?? 0),
      outlineColor,
      // shadow / box colour
      s.borderStyle === 3 ? outlineColor : assColor("#000000", s.shadowAlpha ?? 140),
      s.bold === false ? 0 : -1,
      0,
      0,
      0,
      100,
      100,
      0,
      0,
      s.borderStyle ?? 1,
      round2(s.outline),
      round2(s.shadow ?? 0),
      s.alignment,
      Math.round(s.marginX ?? 40),
      Math.round(s.marginX ?? 40),
      Math.round(s.marginV ?? 40),
      1,
    ].join(",");
  };
  const line = (l: AssLine) => {
    const tags = [
      l.pos ? `\\an${l.align ?? 5}\\pos(${Math.round(l.pos.x)},${Math.round(l.pos.y)})` : "",
      l.fadeMs ? `\\fad(${l.fadeMs},${Math.round(l.fadeMs * 0.6)})` : "",
      l.tags ?? "",
    ].join("");
    const body = "markup" in l ? l.markup : assText(l.text);
    return `Dialogue: ${l.layer ?? 0},${assTime(l.start)},${assTime(l.end)},${l.style},,0,0,0,,${tags ? `{${tags}}` : ""}${body}`;
  };
  return [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    // no automatic line breaks: caption lines are fitted (and split) before they get here
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    ...styles.map(style),
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ...lines.map(line),
    "",
  ].join("\n");
}

/** A rounded rectangle as an ASS drawing (for \p1), `width` x `height`, corner `radius`. */
export function roundedBox(width: number, height: number, radius: number) {
  const w = Math.round(width);
  const h = Math.round(height);
  const r = Math.round(Math.min(radius, w / 2, h / 2));
  const k = Math.round(r * 0.45); // control point: close to a quarter circle
  return [
    `m ${r} 0 l ${w - r} 0 b ${w - k} 0 ${w} ${k} ${w} ${r}`,
    `l ${w} ${h - r} b ${w} ${h - k} ${w - k} ${h} ${w - r} ${h}`,
    `l ${r} ${h} b ${k} ${h} 0 ${h - k} 0 ${h - r}`,
    `l 0 ${r} b 0 ${k} ${k} 0 ${r} 0`,
  ].join(" ");
}

const round = (value: number) => Math.round(value * 1000) / 1000;
const round2 = (value: number) => Math.round(value * 100) / 100;
