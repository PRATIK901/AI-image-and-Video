// Choices in the brand-kit editor (/app/brand-kit): caption fonts, CTA buttons, end-card styles,
// tones of voice, and the values a new kit starts with.
//
// Tones and end-card styles are also checked by the database
// (supabase/migrations/20261218051455_brand_kit_editor.sql): add a value there too (new migration).
// Fonts: every id here needs a matching next/font entry in src/components/brand-kit/caption-fonts.ts,
// and the same font file in worker/assets/fonts + worker/src/render/fonts.ts. All are free Google Fonts (OFL).

const ids = <T extends readonly { id: string }[]>(items: T) =>
  items.map((item) => item.id) as [T[number]["id"], ...T[number]["id"][]];

/** Caption fonts. `hindi` = also has Devanagari letters, for Hindi captions. */
export const captionFonts = [
  { id: "poppins", name: "Poppins", hindi: true, note: "Clean and friendly" },
  { id: "montserrat", name: "Montserrat", hindi: false, note: "Modern and bold" },
  { id: "anton", name: "Anton", hindi: false, note: "Tall, loud, all-caps feel" },
  { id: "baloo-2", name: "Baloo 2", hindi: true, note: "Round and playful" },
  { id: "mukta", name: "Mukta", hindi: true, note: "Simple and easy to read" },
  { id: "hind", name: "Hind", hindi: true, note: "Neutral and professional" },
  { id: "rozha-one", name: "Rozha One", hindi: true, note: "Elegant display serif" },
  { id: "playfair-display", name: "Playfair Display", hindi: false, note: "Luxury serif" },
] as const;

export type CaptionFontId = (typeof captionFonts)[number]["id"];
export const captionFontIds = ids(captionFonts);

/** Ready-made button texts for the end card. Users can also type their own (max 30 characters). */
export const ctaPresets = [
  "Shop now",
  "Order on WhatsApp",
  "Buy now",
  "Order now",
  "Get yours today",
] as const;

export const CTA_MAX_LENGTH = 30;

/** Colours used on end cards that aren't the brand's own (part of the ad, not of our app theme). */
export const endCardInk = { light: "#FFFFFF", dark: "#0B0B0F" } as const;

/** The last 2–3 seconds of every ad. */
export const endCardStyles = [
  {
    id: "minimal",
    name: "Minimal dark",
    description: "Near-black background, your logo and a bright button.",
  },
  {
    id: "light",
    name: "Clean light",
    description: "White background with your logo for light backgrounds.",
  },
  { id: "bold", name: "Bold colour", description: "The whole screen in your main colour." },
  { id: "gradient", name: "Gradient", description: "Your main colour fading into your second." },
] as const;

export type EndCardStyleId = (typeof endCardStyles)[number]["id"];
export const endCardStyleIds = ids(endCardStyles);

/**
 * How scripts and captions should sound. `sample` is the caption shown in the live preview:
 * `text` then `highlight` (the word that pops in the accent colour).
 */
export const tones = [
  {
    id: "fun",
    name: "Fun",
    description: "Playful, high energy, made for Reels.",
    sample: { text: "Okay, this serum is a whole", highlight: "vibe" },
  },
  {
    id: "premium",
    name: "Premium",
    description: "Calm, confident and polished.",
    sample: { text: "Crafted for skin that", highlight: "glows" },
  },
  {
    id: "desi",
    name: "Desi",
    description: "Warm Hinglish, like a friend's tip.",
    sample: { text: "Glow aisa ki sab", highlight: "poochenge" },
  },
  {
    id: "professional",
    name: "Professional",
    description: "Clear and factual, no slang.",
    sample: { text: "A lightweight vitamin C serum for", highlight: "daily care" },
  },
] as const;

export type ToneId = (typeof tones)[number]["id"];
export const toneIds = ids(tones);

/** What a new brand kit starts with. Colours are replaced by the logo's colours on upload. */
export const brandKitDefaults = {
  name: "My brand",
  primaryColor: "#7C3AED",
  secondaryColor: "#06B6D4",
  accentColor: "#FACC15",
  font: "poppins",
  tone: "fun",
  ctaText: "Shop now",
  endCardStyle: "minimal",
} as const satisfies {
  name: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  font: CaptionFontId;
  tone: ToneId;
  ctaText: string;
  endCardStyle: EndCardStyleId;
};

/** Brand kits per workspace (agencies keep one per client brand). */
export const MAX_BRAND_KITS = 25;
