import { readFileSync } from "node:fs";
import { join } from "node:path";
import opentype from "opentype.js";
import { captionFonts, type CaptionFontId } from "@config/brand-kit";

// The fonts bundled with the worker (assets/fonts, all OFL; licences in assets/fonts/licenses).
// FFmpeg is told to use that folder (subtitles fontsdir), so captions look the same on Railway
// and on any computer. A new brand-kit caption font (config/brand-kit.ts) needs its file here:
// the Record below won't type-check without it.

export type FontFace = {
  /** Family name inside the font file (what the ASS file asks for). */
  family: string;
  file: string;
  /** Has a real bold weight (false = only one heavy weight: never let libass fake bold). */
  bold: boolean;
  /** Has Devanagari letters (Hindi). */
  devanagari: boolean;
};

const files: Record<CaptionFontId, { file: string; bold: boolean }> = {
  poppins: { file: "Poppins-Bold.ttf", bold: true },
  montserrat: { file: "Montserrat-ExtraBold.ttf", bold: true },
  anton: { file: "Anton-Regular.ttf", bold: false },
  "baloo-2": { file: "Baloo2-Bold.ttf", bold: true },
  mukta: { file: "Mukta-Bold.ttf", bold: true },
  hind: { file: "Hind-Bold.ttf", bold: true },
  "rozha-one": { file: "RozhaOne-Regular.ttf", bold: false },
  "playfair-display": { file: "PlayfairDisplay-Bold.ttf", bold: true },
};

export const notoSans: FontFace = {
  family: "Noto Sans",
  file: "NotoSans-Bold.ttf",
  bold: true,
  devanagari: false,
};
export const notoSansDevanagari: FontFace = {
  family: "Noto Sans Devanagari",
  file: "NotoSansDevanagari-Bold.ttf",
  bold: true,
  devanagari: true,
};

const DEVANAGARI = /\p{Script=Devanagari}/u;

/**
 * The face for some caption text: the brand kit's font, unless the text is Hindi and that
 * font has no Devanagari letters (then Noto Sans Devanagari). Unknown font → Noto Sans.
 */
export function faceFor(fontId: string | null | undefined, text: string): FontFace {
  const font = captionFonts.find((item) => item.id === fontId);
  const hindi = DEVANAGARI.test(text);
  if (!font) return hindi ? notoSansDevanagari : notoSans;
  if (hindi && !font.hindi) return notoSansDevanagari;
  const { file, bold } = files[font.id];
  return { family: font.name, file, bold, devanagari: font.hindi };
}

/** Width in pixels of `text` drawn in `face` at ASS font size `size`. */
export type Measure = (text: string, face: FontFace, size: number) => number;

/**
 * Measures text like libass does: an ASS font size is the font's full height (Windows ascent +
 * descent), not its em size. Shaping of Hindi is approximate (a little wider than drawn).
 */
export function createMeasure(fontsDir: string): Measure {
  const cache = new Map<string, opentype.Font>();
  const load = (file: string) => {
    let font = cache.get(file);
    if (!font) {
      const bytes = readFileSync(join(fontsDir, file));
      font = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
      cache.set(file, font);
    }
    return font;
  };
  return (text, face, size) => {
    const font = load(face.file);
    const { usWinAscent, usWinDescent } = font.tables.os2 as unknown as {
      usWinAscent: number;
      usWinDescent: number;
    };
    return (font.getAdvanceWidth(text, font.unitsPerEm) * size) / (usWinAscent + usWinDescent);
  };
}

/** Every font file the worker bundles (the sample and tests check they exist). */
export const fontFiles = [
  notoSans.file,
  "NotoSans-Regular.ttf",
  notoSansDevanagari.file,
  ...Object.values(files).map((item) => item.file),
];
