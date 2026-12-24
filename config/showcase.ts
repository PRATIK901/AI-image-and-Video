// Showcase gallery: sample ads shown on /showcase (all) and on the home page (first 8).
//
// To add an ad:
//   1. Put the MP4 (with sound), a poster JPG (first frame) and its captions (<id>.vtt, WebVTT:
//      what is said and important sounds, in the ad's language) in public/showcase/.
//   2. Add an entry below. `id` is a short slug: it is also sent as /signup?template=<id>.
//   3. Pick category, language, aspect and tier from the lists below (TypeScript checks them).
//
// The current files are generated placeholders ("Sample ad - replace me") with a soft chord
// as stand-in sound. Hooks follow the script rules in CLAUDE.md (no fake testimonials,
// medical or income claims). Presenters are AI-generated, never real people.

export const showcaseCategories = [
  "Beauty & skincare",
  "Fashion",
  "Food & beverage",
  "Gadgets",
  "Festival",
] as const;
export const showcaseLanguages = ["English", "Hindi", "Hinglish"] as const;
export const showcaseAspects = ["9:16", "4:5", "1:1"] as const;
/** Same tiers as the products we sell (Standard / HD / Premium ads). */
export const showcaseTiers = ["Standard", "HD", "Premium"] as const;

export type ShowcaseCategory = (typeof showcaseCategories)[number];
export type ShowcaseLanguage = (typeof showcaseLanguages)[number];
export type ShowcaseAspect = (typeof showcaseAspects)[number];
export type ShowcaseTier = (typeof showcaseTiers)[number];

export type ShowcaseItem = {
  /** Unique slug, also used as the template id in /signup?template=… */
  id: string;
  /** Product shown in the ad. */
  title: string;
  /** Opening line of the ad (shown in the player). */
  hook: string;
  /** Name of the AI presenter. */
  presenter: string;
  category: ShowcaseCategory;
  language: ShowcaseLanguage;
  aspect: ShowcaseAspect;
  tier: ShowcaseTier;
  /** Path under /public. */
  video: string;
  poster: string;
  /** Captions for the player (WebVTT, path under /public). The test checks every file exists. */
  captions: string;
};

// Builds the file paths from the id, so each entry stays short.
function item(entry: Omit<ShowcaseItem, "video" | "poster" | "captions">): ShowcaseItem {
  const base = `/showcase/${entry.id}`;
  return { ...entry, video: `${base}.mp4`, poster: `${base}.jpg`, captions: `${base}.vtt` };
}

// The first 8 appear on the home page, so keep a good mix of shapes at the top.
export const showcaseItems: ShowcaseItem[] = [
  item({
    id: "glow-serum-hinglish",
    title: "Glow Serum",
    hook: "POV: your skincare shelf finally has a favourite.",
    presenter: "Meera",
    category: "Beauty & skincare",
    language: "Hinglish",
    aspect: "9:16",
    tier: "Standard",
  }),
  item({
    id: "kurta-edit-hindi",
    title: "Kurta Edit",
    hook: "इस त्योहार, कुर्ता हो तो ऐसा।",
    presenter: "Kabir",
    category: "Fashion",
    language: "Hindi",
    aspect: "4:5",
    tier: "HD",
  }),
  item({
    id: "masala-chips-english",
    title: "Masala Chips",
    hook: "The crunch you can almost hear through the screen.",
    presenter: "Rohan",
    category: "Food & beverage",
    language: "English",
    aspect: "1:1",
    tier: "Standard",
  }),
  item({
    id: "earbuds-pro-hinglish",
    title: "Earbuds Pro",
    hook: "Metro mein bhi, sirf aapka music.",
    presenter: "Aisha",
    category: "Gadgets",
    language: "Hinglish",
    aspect: "9:16",
    tier: "Premium",
  }),
  item({
    id: "diwali-gift-box-hindi",
    title: "Diwali Gift Box",
    hook: "इस दिवाली, तोहफ़ा कुछ ख़ास।",
    presenter: "Priya",
    category: "Festival",
    language: "Hindi",
    aspect: "4:5",
    tier: "HD",
  }),
  item({
    id: "matte-lipstick-english",
    title: "Matte Lipstick",
    hook: "One swipe, full colour. Meet your new everyday shade.",
    presenter: "Zoya",
    category: "Beauty & skincare",
    language: "English",
    aspect: "4:5",
    tier: "Premium",
  }),
  item({
    id: "cold-coffee-hinglish",
    title: "Cold Coffee",
    hook: "Office ki 4 baje wali craving, sorted.",
    presenter: "Arjun",
    category: "Food & beverage",
    language: "Hinglish",
    aspect: "9:16",
    tier: "Standard",
  }),
  item({
    id: "smartwatch-english",
    title: "Smartwatch",
    hook: "Your whole day, on one screen.",
    presenter: "Dev",
    category: "Gadgets",
    language: "English",
    aspect: "1:1",
    tier: "HD",
  }),
  item({
    id: "wedding-lehenga-hinglish",
    title: "Wedding Lehenga",
    hook: "Sangeet ka look? Yeh dekho.",
    presenter: "Neha",
    category: "Fashion",
    language: "Hinglish",
    aspect: "9:16",
    tier: "Premium",
  }),
  item({
    id: "holi-colours-hinglish",
    title: "Holi Colours",
    hook: "Is Holi, rang bhi aur style bhi.",
    presenter: "Sana",
    category: "Festival",
    language: "Hinglish",
    aspect: "1:1",
    tier: "Standard",
  }),
  item({
    id: "sunscreen-english",
    title: "Daily Sunscreen",
    hook: "The one step before you step out.",
    presenter: "Liam",
    category: "Beauty & skincare",
    language: "English",
    aspect: "9:16",
    tier: "HD",
  }),
  item({
    id: "protein-bar-hindi",
    title: "Protein Bar",
    hook: "भूख लगी? स्नैक तैयार है।",
    presenter: "Kabir",
    category: "Food & beverage",
    language: "Hindi",
    aspect: "4:5",
    tier: "Standard",
  }),
];

/** Language code for each language, so screen readers pronounce hooks correctly. */
export const languageCodes: Record<ShowcaseLanguage, string> = {
  English: "en-IN",
  Hindi: "hi",
  Hinglish: "hi-Latn",
};

/** Words for the showcase page and the home-page section. */
export const showcaseContent = {
  page: {
    eyebrow: "Showcase",
    title: "Ads made with AI presenters",
    description:
      "Browse sample ads by category, language, format and quality. Tap any ad to watch it with sound.",
  },
  home: {
    eyebrow: "Showcase",
    title: "See what brands can make",
    description: "Hover or tap to play. Open any ad to watch it with sound.",
    cta: "See all ads",
  },
  modalCta: "Make one like this",
};
