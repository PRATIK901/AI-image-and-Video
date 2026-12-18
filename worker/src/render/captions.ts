// Burned-in text, written as an ASS subtitle file that FFmpeg draws with libass (which shapes
// Hindi / Devanagari correctly). Pure; tested in captions.test.ts.
//
// MiniMax gives no word timestamps, so word times are ESTIMATED: the voice-over's length is
// shared between the words by their length, with small pauses after commas and full stops.
// When a voice model gives real timestamps, pass them in instead of estimateWordTimings().
// Caption looks (the brand kit's styles) come in the next prompt; this is one clear default.

export type Word = { text: string; start: number; end: number };
export type Cue = { text: string; start: number; end: number };

const LETTERS = /[\p{L}\p{N}]/gu;

function weightOf(word: string) {
  const letters = word.match(LETTERS)?.length ?? 0;
  let weight = Math.max(1, letters) + 1.5;
  if (/[.!?।]["'”’)]*$/.test(word))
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
  const weights = words.map(weightOf);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let at = start + lead;
  return words.map((word, index) => {
    const length = (usable * weights[index]) / total;
    const timed = { text: word, start: round(at), end: round(at + length) };
    at += length;
    return timed;
  });
}

/** Words → short caption lines (at most 3 words / 16 letters; a new line after a sentence). */
export function groupCues(words: Word[], limits = { maxWords: 3, maxChars: 16 }): Cue[] {
  const cues: Cue[] = [];
  let current: Word[] = [];
  const flush = () => {
    if (current.length === 0) return;
    cues.push({
      text: current.map((word) => word.text).join(" "),
      start: current[0].start,
      end: current[current.length - 1].end,
    });
    current = [];
  };
  for (const word of words) {
    const chars = [...current, word].map((item) => item.text).join(" ").length;
    if (current.length >= limits.maxWords || (current.length > 0 && chars > limits.maxChars))
      flush();
    current.push(word);
    if (/[.!?।]["'”’)]*$/.test(word.text)) flush();
  }
  flush();
  return cues;
}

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

/** "12.3456" → "0:00:12.35" */
export function assTime(seconds: number) {
  const cs = Math.max(0, Math.round(seconds * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const rest = cs % 100;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(rest).padStart(2, "0")}`;
}

/** User text is drawn as text: no ASS override tags, no line breaks. */
export const assText = (text: string) =>
  text
    .replace(/\\/g, "＼")
    .replace(/[{}]/g, (c) => (c === "{" ? "(" : ")"))
    .replace(/\s+/g, " ")
    .trim();

export type AssStyle = {
  name: string;
  font?: string;
  size: number;
  color: string; // "#RRGGBB"
  alpha?: number;
  bold?: boolean;
  outline: number;
  outlineColor?: string;
  shadow?: number;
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
  text: string;
  /** Exact centre point, overrides the style's position. */
  pos?: { x: number; y: number };
  fadeMs?: number;
};

/** Default font (Docker image: fonts-noto-core; Devanagari falls back to Noto Sans Devanagari). */
export const DEFAULT_FONT = "Noto Sans";

export function buildAss(width: number, height: number, styles: AssStyle[], lines: AssLine[]) {
  const style = (s: AssStyle) => {
    const outlineColor = assColor(
      s.outlineColor ?? "#000000",
      s.borderStyle === 3 ? (s.alpha ?? 0) : 0,
    );
    return [
      `Style: ${s.name}`,
      s.font ?? DEFAULT_FONT,
      Math.round(s.size),
      assColor(s.color, s.alpha ?? 0),
      assColor(s.color, s.alpha ?? 0),
      outlineColor,
      // shadow / box colour
      s.borderStyle === 3 ? outlineColor : assColor("#000000", 140),
      s.bold === false ? 0 : -1,
      0,
      0,
      0,
      100,
      100,
      0,
      0,
      s.borderStyle ?? 1,
      Math.round(s.outline),
      Math.round(s.shadow ?? 0),
      s.alignment,
      Math.round(s.marginX ?? 40),
      Math.round(s.marginX ?? 40),
      Math.round(s.marginV ?? 40),
      1,
    ].join(",");
  };
  const line = (l: AssLine) => {
    const tags = [
      l.pos ? `\\an5\\pos(${Math.round(l.pos.x)},${Math.round(l.pos.y)})` : "",
      l.fadeMs ? `\\fad(${l.fadeMs},0)` : "",
    ].join("");
    const text = `${tags ? `{${tags}}` : ""}${assText(l.text)}`;
    return `Dialogue: 0,${assTime(l.start)},${assTime(l.end)},${l.style},,0,0,0,,${text}`;
  };
  return [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "WrapStyle: 0",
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

const round = (value: number) => Math.round(value * 1000) / 1000;
