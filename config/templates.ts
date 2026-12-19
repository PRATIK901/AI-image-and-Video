import type { CaptionStyleId, MusicMoodId } from "@config/ad-style";
import type { ToneId } from "@config/brand-kit";
import type { HookStyleId } from "@config/hooks";

// Ad templates ("recipes"): ready-made choices that prefill the create-ad wizard
// (/app/create?template=<id>): hook styles, tone, music, caption style, end-card button text,
// and the B-roll camera directions (read by the server from here, never from the browser).
// Shown on /app/templates and the /app home, with "Trending now" for festivals coming up.
//
// Rules for a recipe (CLAUDE.md rule 6): no medical, body or income claims, no fake personal
// testimonials, never an invented discount, deadline or stock number. `offer` is only set where
// the template IS the offer (COD, free delivery), and its copy says to use it only if true.
// Previews: placeholder sample videos (public/samples/) until real template videos exist
// (DOCUMENTATION.md → "Ad templates").

export const templateCategories = [
  { id: "festival", label: "Festivals" },
  { id: "sale", label: "Sales & offers" },
  { id: "content", label: "Content styles" },
  { id: "agency", label: "Agency" },
] as const;

export type TemplateCategory = (typeof templateCategories)[number]["id"];

/**
 * When a template is in season:
 *  - fixed: the same day every year (month 1–12, day)
 *  - dates: festivals on the lunar calendar. APPROXIMATE main days (they depend on the
 *    calendar / moon sighting), only used to decide "Trending now". Add next year's dates every
 *    year; never show them as exact dates (the card says "date varies").
 *  - window: a season from one day to another ("MM-DD"; it may run over New Year)
 */
export type TemplateSeason =
  | { kind: "fixed"; month: number; day: number }
  | { kind: "dates"; dates: string[] }
  | { kind: "window"; from: string; to: string };

export type AdTemplate = {
  id: string;
  name: string;
  emoji: string;
  category: TemplateCategory;
  /** Shown on the card, e.g. "25 December" or "Oct–Nov (date varies)". */
  when: string | null;
  season: TemplateSeason | null;
  /** Card copy: what the ad is about. */
  description: string;
  /** An example opening line (inspiration; the real script is written per product). */
  hook: string;
  /** A rule to remember, shown on the card (e.g. "Only if you really offer COD"). */
  note?: string;
  preview: { video: string; poster: string };
  // ---- what it fills in ----
  hookStyles: HookStyleId[];
  tone: ToneId;
  music: MusicMoodId;
  captionStyle: CaptionStyleId;
  /** End-card button text (≤ CTA_MAX_LENGTH, config/brand-kit.ts; tested). */
  endCardText: string;
  /** The script writer's "festival or season" field. */
  festival: string;
  /** The script's offer: only where the template is the offer itself. */
  offer?: string;
  /** Camera directions for the B-roll clips (each animates one product photo). */
  brollPrompts: [string, string];
};

const sample = (n: string) => ({ video: `/samples/${n}.mp4`, poster: `/samples/${n}.jpg` });

/** Said at the end of every B-roll direction, so the product is never changed. */
const KEEP = "The product stays exactly as in the photo, vertical framing, no text.";

export const adTemplates: readonly AdTemplate[] = [
  // ---------- festivals ----------
  {
    id: "diwali-sale",
    name: "Diwali sale",
    emoji: "🪔",
    category: "festival",
    when: "Oct–Nov (date varies)",
    season: { kind: "dates", dates: ["2026-11-08", "2027-10-29"] },
    description: "The biggest shopping season: gifting, gift boxes and your festive offer.",
    hook: "This Diwali, gift something they'll actually use.",
    preview: sample("sample-05"),
    hookStyles: ["festival-offer", "offer-urgency", "pov"],
    tone: "desi",
    music: "festive",
    captionStyle: "bold-pop",
    endCardText: "Shop the Diwali sale",
    festival: "Diwali",
    brollPrompts: [
      `Slow push-in on the product surrounded by glowing clay diyas and marigold petals, warm golden fairy-light bokeh behind it. ${KEEP}`,
      `Gentle orbit around the product on a festive table with a gift box and rangoli, soft warm candlelight flickering. ${KEEP}`,
    ],
  },
  {
    id: "holi-offer",
    name: "Holi offer",
    emoji: "🎨",
    category: "festival",
    when: "Feb–Mar (date varies)",
    season: { kind: "dates", dates: ["2026-03-04", "2027-03-22"] },
    description: "Colourful and playful: getting ready for Holi, or the after-Holi routine.",
    hook: "Played Holi? Here's what your weekend needs.",
    preview: sample("sample-06"),
    hookStyles: ["festival-offer", "pov"],
    tone: "fun",
    music: "upbeat",
    captionStyle: "emoji",
    endCardText: "Shop the Holi offer",
    festival: "Holi",
    brollPrompts: [
      `Slow push-in on the product with soft clouds of pink, yellow and green gulal powder drifting in the background, bright daylight. ${KEEP}`,
      `Playful tilt across the product on a white surface sprinkled with colourful powder, cheerful bright light. ${KEEP}`,
    ],
  },
  {
    id: "raksha-bandhan",
    name: "Raksha Bandhan gift",
    emoji: "🎁",
    category: "festival",
    when: "August (date varies)",
    season: { kind: "dates", dates: ["2026-08-28", "2027-08-17"] },
    description: "The gift for a brother or sister, near or far.",
    hook: "Still haven't picked a Rakhi gift? This one's easy.",
    preview: sample("sample-05"),
    hookStyles: ["festival-offer", "problem-solution"],
    tone: "desi",
    music: "festive",
    captionStyle: "karaoke",
    endCardText: "Gift it this Rakhi",
    festival: "Raksha Bandhan",
    brollPrompts: [
      `Slow push-in on the product next to a colourful rakhi thread and a small wrapped gift, soft warm morning light. ${KEEP}`,
      `Gentle reveal as a ribboned gift box lid lifts beside the product, warm festive tones, shallow depth of field. ${KEEP}`,
    ],
  },
  {
    id: "eid-special",
    name: "Eid special",
    emoji: "🌙",
    category: "festival",
    when: "Date varies each year",
    // Eid al-Fitr and Eid al-Adha (approximate, moon sighting)
    season: { kind: "dates", dates: ["2026-03-20", "2026-05-27", "2027-03-10", "2027-05-17"] },
    description: "Festive looks, gifting and family-feast moments.",
    hook: "Your Eid look isn't complete without this.",
    preview: sample("sample-09"),
    hookStyles: ["festival-offer", "pov"],
    tone: "premium",
    music: "festive",
    captionStyle: "minimal",
    endCardText: "Shop the Eid edit",
    festival: "Eid",
    brollPrompts: [
      `Slow push-in on the product beside a softly glowing lantern and a crescent-moon decoration, deep blue and gold evening light. ${KEEP}`,
      `Elegant orbit around the product on a festive table with dates and a small gift, warm golden light. ${KEEP}`,
    ],
  },
  {
    id: "christmas-sale",
    name: "Christmas sale",
    emoji: "🎄",
    category: "festival",
    when: "25 December",
    season: { kind: "fixed", month: 12, day: 25 },
    description: "Secret Santa, gift guides and your year-end offer.",
    hook: "Still looking for the perfect Secret Santa gift?",
    preview: sample("sample-01"),
    hookStyles: ["festival-offer", "three-reasons"],
    tone: "fun",
    music: "festive",
    captionStyle: "bold-pop",
    endCardText: "Shop the Christmas sale",
    festival: "Christmas",
    brollPrompts: [
      `Slow push-in on the product under a small decorated Christmas tree with red and gold baubles, twinkling fairy lights behind it. ${KEEP}`,
      `Gentle orbit around the product next to wrapped presents and pine branches, cosy warm light. ${KEEP}`,
    ],
  },
  {
    id: "wedding-season",
    name: "Wedding season",
    emoji: "💍",
    category: "festival",
    when: "November–February",
    season: { kind: "window", from: "11-01", to: "02-28" },
    description: "Shaadi-ready looks, gifting and getting ready for a busy season.",
    hook: "Three weddings this month? Here's your secret.",
    preview: sample("sample-09"),
    hookStyles: ["pov", "festival-offer"],
    tone: "premium",
    music: "festive",
    captionStyle: "karaoke",
    endCardText: "Get shaadi-ready",
    festival: "Wedding season",
    brollPrompts: [
      `Slow push-in on the product on a velvet tray with marigold and rose petals, soft golden wedding lights in the background. ${KEEP}`,
      `Elegant slide past the product on a dressing table with bangles and a mirror, warm glamorous light. ${KEEP}`,
    ],
  },
  {
    id: "independence-day-sale",
    name: "Independence Day sale",
    emoji: "🇮🇳",
    category: "festival",
    when: "15 August",
    season: { kind: "fixed", month: 8, day: 15 },
    description: "A proud, made-in-India feel for your freedom-sale offer.",
    hook: "Made in India, loved everywhere — and on sale this week.",
    preview: sample("sample-04"),
    hookStyles: ["festival-offer", "three-reasons"],
    tone: "desi",
    music: "upbeat",
    captionStyle: "bold-pop",
    endCardText: "Shop the freedom sale",
    festival: "Independence Day",
    brollPrompts: [
      `Slow push-in on the product on a clean surface with soft saffron, white and green fabric draped behind it, bright morning light. ${KEEP}`,
      `Gentle orbit around the product with a softly blurred tricolour bunting in the background, crisp daylight. ${KEEP}`,
    ],
  },
  // ---------- sales and offers ----------
  {
    id: "monsoon-sale",
    name: "Monsoon sale",
    emoji: "🌧️",
    category: "sale",
    when: "June–September",
    season: { kind: "window", from: "06-15", to: "09-15" },
    description: "Rainy-day moods and your monsoon offer.",
    hook: "Rainy day plans: stay in, treat yourself.",
    preview: sample("sample-07"),
    hookStyles: ["pov", "offer-urgency"],
    tone: "fun",
    music: "calm",
    captionStyle: "minimal",
    endCardText: "Shop the monsoon sale",
    festival: "Monsoon sale",
    brollPrompts: [
      `Slow push-in on the product by a window with raindrops running down the glass, soft grey-blue light and a warm lamp glow. ${KEEP}`,
      `Gentle orbit around the product on a wet stone surface with fresh green leaves, soft diffused rainy light. ${KEEP}`,
    ],
  },
  {
    id: "new-launch",
    name: "New launch",
    emoji: "🚀",
    category: "sale",
    when: null,
    season: null,
    description: "Introduce something new: what it is and why it's worth a look.",
    hook: "It's finally here — meet our newest drop.",
    preview: sample("sample-08"),
    hookStyles: ["pov", "three-reasons", "problem-solution"],
    tone: "premium",
    music: "upbeat",
    captionStyle: "bold-pop",
    endCardText: "Be the first to try it",
    festival: "",
    brollPrompts: [
      `Dramatic reveal: the camera slowly rises to show the product on a dark glossy surface, a soft spotlight sweeping across it. ${KEEP}`,
      `Slow orbit around the product with a clean gradient background and subtle light flares, premium launch feel. ${KEEP}`,
    ],
  },
  {
    id: "limited-stock",
    name: "Limited stock",
    emoji: "⏳",
    category: "sale",
    when: null,
    season: null,
    description: "A reason to act now, for a drop or batch that really is limited.",
    hook: "Last batch sold out in days. Don't miss this one.",
    note: "Only if stock really is limited. Never add a number you can't prove.",
    preview: sample("sample-02"),
    hookStyles: ["offer-urgency", "pov"],
    tone: "fun",
    music: "upbeat",
    captionStyle: "boxed",
    endCardText: "Order before it's gone",
    festival: "",
    brollPrompts: [
      `Fast-paced push-in on the product on a clean counter, crisp light with a quick highlight sweep, energetic feel. ${KEEP}`,
      `Quick orbit around the product, bold contrast lighting with a darker background, urgent premium feel. ${KEEP}`,
    ],
  },
  {
    id: "free-delivery",
    name: "Free delivery",
    emoji: "🚚",
    category: "sale",
    when: null,
    season: null,
    description: "Lead with free delivery: one less reason not to order.",
    hook: "Free delivery, straight to your door.",
    note: "Only if you really offer free delivery (add your minimum order, if any).",
    preview: sample("sample-03"),
    hookStyles: ["offer-urgency", "problem-solution"],
    tone: "fun",
    music: "upbeat",
    captionStyle: "bold-pop",
    endCardText: "Order now, free delivery",
    festival: "",
    offer: "Free delivery",
    brollPrompts: [
      `Slow push-in on the product next to a neat cardboard delivery box at a doorstep, bright friendly daylight. ${KEEP}`,
      `Gentle reveal as the product slides into frame beside an opened parcel, soft clean light. ${KEEP}`,
    ],
  },
  {
    id: "cod-available",
    name: "COD available",
    emoji: "💵",
    category: "sale",
    when: null,
    season: null,
    description: "Cash on delivery: pay when it arrives, the trust signal Indian buyers look for.",
    hook: "Pay when it arrives. Cash on delivery is on.",
    note: "Only if you really offer cash on delivery.",
    preview: sample("sample-04"),
    hookStyles: ["problem-solution", "offer-urgency"],
    tone: "desi",
    music: "upbeat",
    captionStyle: "boxed",
    endCardText: "Order now, pay on delivery",
    festival: "",
    offer: "Cash on delivery available",
    brollPrompts: [
      `Slow push-in on the product beside a delivery parcel on a home table, warm everyday light, trustworthy feel. ${KEEP}`,
      `Gentle orbit around the product on a clean surface, soft natural light, simple and honest look. ${KEEP}`,
    ],
  },
  // ---------- content styles ----------
  {
    id: "skincare-routine",
    name: "Skincare routine",
    emoji: "🧴",
    category: "content",
    when: null,
    season: null,
    description: "Where the product fits in a simple routine: texture, steps, how it feels.",
    hook: "POV: your 3-step morning routine finally fits in 5 minutes.",
    note: "Texture, steps and feel only: no medical or skin-result claims.",
    preview: sample("sample-01"),
    hookStyles: ["pov", "three-reasons"],
    tone: "premium",
    music: "calm",
    captionStyle: "minimal",
    endCardText: "Add it to your routine",
    festival: "",
    brollPrompts: [
      `Slow push-in on the product on a marble bathroom shelf with a small towel and a plant, soft morning window light. ${KEEP}`,
      `Gentle orbit around the product with water droplets on the surface, fresh clean light, spa-like calm. ${KEEP}`,
    ],
  },
  {
    id: "unboxing",
    name: "Unboxing",
    emoji: "📦",
    category: "content",
    when: null,
    season: null,
    description: "The fun of opening the box: packaging, first look, what's inside.",
    hook: "Okay, let's open this… look at that packaging.",
    preview: sample("sample-08"),
    hookStyles: ["unboxing", "pov"],
    tone: "fun",
    music: "upbeat",
    captionStyle: "emoji",
    endCardText: "Get yours today",
    festival: "",
    brollPrompts: [
      `Top-down shot as a box lid slowly lifts to reveal the product nestled inside tissue paper, soft bright light. ${KEEP}`,
      `Slow push-in on the product just taken out of its box, packaging softly blurred behind it, clean daylight. ${KEEP}`,
    ],
  },
  {
    id: "before-after",
    name: "Before / after",
    emoji: "✨",
    category: "content",
    when: null,
    season: null,
    description: "Contrast the routine, effort or mess before and after — never body results.",
    hook: "Before: 10 minutes of fuss. After: one step and done.",
    note: "Effort, time and look-and-feel only: no medical, health or body results.",
    preview: sample("sample-06"),
    hookStyles: ["before-after", "problem-solution"],
    tone: "fun",
    music: "upbeat",
    captionStyle: "bold-pop",
    endCardText: "Make it easy",
    festival: "",
    brollPrompts: [
      `Slow push-in from a cluttered, dim corner of a table to the product standing neat and bright in clean light. ${KEEP}`,
      `Gentle slide across the product on a tidy, sunlit surface, calm and organised feel. ${KEEP}`,
    ],
  },
  {
    id: "founder-story",
    name: "Founder story",
    emoji: "🌱",
    category: "content",
    when: null,
    season: null,
    description: "Why the brand exists, told about the founders — never pretending to be them.",
    hook: "This brand started with one simple question.",
    note: "The presenter tells your story in the third person, from your product notes.",
    preview: sample("sample-03"),
    hookStyles: ["problem-solution", "pov"],
    tone: "professional",
    music: "calm",
    captionStyle: "karaoke",
    endCardText: "Discover our story",
    festival: "",
    brollPrompts: [
      `Slow push-in on the product on a wooden workbench with a notebook and simple tools, warm natural light, handmade feel. ${KEEP}`,
      `Gentle orbit around the product in a small bright studio space, soft afternoon light, authentic feel. ${KEEP}`,
    ],
  },
  // ---------- agency ----------
  {
    id: "agency-client-pitch",
    name: "Agency client pitch",
    emoji: "💼",
    category: "agency",
    when: null,
    season: null,
    description:
      "A polished sample ad to show a prospective client what their product could look like.",
    hook: "3 reasons this belongs in your cart.",
    note: "Use the client's own product photos and facts; label it as a sample.",
    preview: sample("sample-02"),
    hookStyles: ["three-reasons", "problem-solution", "pov"],
    tone: "professional",
    music: "calm",
    captionStyle: "minimal",
    endCardText: "Shop now",
    festival: "",
    brollPrompts: [
      `Slow cinematic push-in on the product on a clean studio surface, soft key light with a subtle highlight sweep, premium commercial look. ${KEEP}`,
      `Smooth orbit around the product against a simple gradient backdrop, shallow depth of field, polished brand-film feel. ${KEEP}`,
    ],
  },
];

/** A template by id, or null (also for ids of old templates that were removed). */
export const templateById = (id: string | null | undefined): AdTemplate | null =>
  adTemplates.find((template) => template.id === id) ?? null;
