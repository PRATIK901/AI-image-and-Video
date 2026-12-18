// The "Emoji" caption style: a fitting emoji above some caption lines, picked by keywords
// (English, Hinglish and Hindi). No AI call, nothing invented: only the words already said.
// The pictures are PNGs in worker/assets/emoji/<code>.png (from Noto Color Emoji, OFL), made by
// `npm run emoji` (scripts/make-emoji.ts). A new emoji = a row here + run that script.
// Keep this file free of imports: the script runs it directly with Node.

export type EmojiRule = {
  emoji: string;
  /** Words that trigger it (lower case); "glow*" = any word starting with "glow". */
  words: string[];
};

export const emojiRules: EmojiRule[] = [
  // festivals and occasions first: the most specific
  { emoji: "🪔", words: ["diwali", "deepavali", "festiv*", "tyohar", "दिवाली", "त्योहार"] },
  { emoji: "🎨", words: ["holi", "colour*", "color*", "rangeen", "होली", "रंग*"] },
  { emoji: "💍", words: ["wedding*", "shaadi", "shadi", "bride*", "bridal", "शादी", "दुल्हन"] },
  // then the product and the offer
  {
    emoji: "✨",
    words: [
      "glow*",
      "shine",
      "shiny",
      "skin*",
      "beauty",
      "radiant",
      "chamak*",
      "निखार*",
      "चमक*",
      "त्वचा",
    ],
  },
  {
    emoji: "💧",
    words: ["water*", "hydrat*", "moistur*", "serum*", "dewy", "paani", "पानी", "नमी"],
  },
  {
    emoji: "🌿",
    words: [
      "natural*",
      "organic",
      "herbal",
      "plant*",
      "ayurved*",
      "aloe",
      "neem",
      "आयुर्वेद*",
      "प्राकृतिक",
    ],
  },
  {
    emoji: "☀️",
    words: ["sun", "sunny", "summer*", "spf", "sunscreen*", "dhoop", "garmi", "धूप", "गर्मी"],
  },
  { emoji: "🔥", words: ["hot", "trending", "fire", "bestseller*", "viral", "dhamaka", "धमाका"] },
  { emoji: "😍", words: ["love*", "pyaar", "pyar", "favourite*", "favorite*", "प्यार", "पसंद"] },
  {
    emoji: "⚡",
    words: [
      "fast*",
      "quick*",
      "instant*",
      "energy",
      "power*",
      "charg*",
      "battery",
      "jaldi",
      "जल्दी",
      "तेज़",
    ],
  },
  {
    emoji: "💸",
    words: [
      "price*",
      "save*",
      "saving*",
      "affordable",
      "budget",
      "paisa",
      "paise",
      "rupee*",
      "₹*",
      "sasta",
      "कीमत",
      "सस्ता",
      "पैसे",
    ],
  },
  { emoji: "🏷️", words: ["offer*", "discount*", "coupon*", "code", "deal*", "sale", "ऑफर", "छूट"] },
  {
    emoji: "🛒",
    words: ["shop*", "buy", "order*", "cart", "kharid*", "khareed*", "खरीद*", "ऑर्डर"],
  },
  { emoji: "🎁", words: ["gift*", "free", "bonus", "tohfa", "तोहफा", "मुफ्त"] },
  {
    emoji: "😋",
    words: [
      "tasty",
      "delicious",
      "yummy",
      "snack*",
      "flavour*",
      "flavor*",
      "swad",
      "chatpat*",
      "स्वाद*",
      "मज़ेदार",
    ],
  },
  { emoji: "☕", words: ["coffee", "chai", "tea", "चाय", "कॉफी"] },
  { emoji: "💪", words: ["strong*", "protein", "fitness", "gym", "strength", "taakat", "ताकत"] },
  { emoji: "😴", words: ["sleep*", "night*", "neend", "नींद", "रात"] },
  { emoji: "📱", words: ["phone*", "mobile*", "smartphone*", "फ़ोन", "मोबाइल"] },
  { emoji: "🎧", words: ["sound*", "music", "earbud*", "headphone*", "bass", "आवाज़"] },
  {
    emoji: "👗",
    words: [
      "dress*",
      "fashion*",
      "outfit*",
      "style*",
      "kurta*",
      "kurti*",
      "saree*",
      "कुर्ता",
      "साड़ी",
    ],
  },
  { emoji: "💇", words: ["hair*", "baal", "बाल"] },
  { emoji: "🌸", words: ["fragrance*", "scent*", "perfume*", "floral", "khushboo", "खुशबू"] },
  { emoji: "🚚", words: ["delivery", "deliver*", "shipping", "doorstep"] },
  { emoji: "⏰", words: ["today", "now", "hurry", "aaj", "abhi", "आज", "अभी"] },
  { emoji: "✅", words: ["easy", "easily", "simple", "aasan", "आसान"] },
  { emoji: "🤩", words: ["wow", "amazing", "awesome", "kamaal", "mast", "कमाल"] },
  { emoji: "👀", words: ["look*", "see", "watch*", "dekho", "देखो", "देखिए"] },
  { emoji: "💯", words: ["perfect*", "quality", "premium", "100"] },
  { emoji: "😊", words: ["happy", "smile*", "khush", "खुश"] },
];

/** File name of an emoji's picture: its code points, e.g. "☀️" → "2600.png" (no FE0F). */
export const emojiFile = (emoji: string) =>
  `${[...emoji]
    .map((char) => char.codePointAt(0)!)
    .filter((code) => code !== 0xfe0f)
    .map((code) => code.toString(16))
    .join("-")}.png`;

const tokens = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}₹]+/u)
    .filter(Boolean);

const matches = (token: string, word: string) =>
  word.endsWith("*") ? token.startsWith(word.slice(0, -1)) : token === word;

/** The emoji for a caption line, or null when no keyword fits. */
export function emojiFor(text: string): string | null {
  const words = tokens(text);
  for (const rule of emojiRules) {
    if (words.some((token) => rule.words.some((word) => matches(token, word)))) return rule.emoji;
  }
  return null;
}

/**
 * Emojis for a list of caption lines: "now and then", never on two lines in a row and at most
 * one every `gap` seconds, never the same emoji twice in a row.
 */
export function pickEmojis(cues: { text: string; start: number }[], gap = 2.5): (string | null)[] {
  let lastAt = -Infinity;
  let last: string | null = null;
  let previousHad = false;
  return cues.map((cue) => {
    const emoji = emojiFor(cue.text);
    if (!emoji || previousHad || cue.start - lastAt < gap || emoji === last) {
      previousHad = false;
      return null;
    }
    lastAt = cue.start;
    last = emoji;
    previousHad = true;
    return emoji;
  });
}
