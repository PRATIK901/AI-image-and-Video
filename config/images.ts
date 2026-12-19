// The image studio (/app/images): scene presets, image shapes, tool limits, the creative
// editor's sizes and the gallery. Preset ids and shapes are also checked by the database
// (supabase/migrations/20261219065658_image_studio.sql): change both together (new migration).
// Prices are NOT here: they are the models' `credits` (models table, from config/pricing.ts).

export type ImagePreset = {
  id: string;
  label: string;
  /** Shown under the label in the picker. */
  description: string;
  /** The scene, as told to the image model (src/lib/image-prompts.ts adds the product rules). */
  scene: string;
};

export const imagePresets = [
  {
    id: "studio-white",
    label: "Studio white",
    description: "Clean e-commerce shot on white",
    scene:
      "a clean studio packshot on a seamless pure white background, soft even lighting, a gentle natural shadow under the product",
  },
  {
    id: "lifestyle-home",
    label: "Lifestyle home",
    description: "In a bright, modern Indian home",
    scene:
      "a lifestyle photo in a bright, modern Indian home: the product on a wooden table or shelf, warm daylight from a window, soft out-of-focus interior behind it",
  },
  {
    id: "festive-diwali",
    label: "Festive Diwali",
    description: "Diyas, marigolds, warm lights",
    scene:
      "a festive Diwali scene: lit clay diyas, marigold flowers and a little rangoli around the product, warm golden fairy-light bokeh in the background",
  },
  {
    id: "outdoor",
    label: "Outdoor",
    description: "Natural light, outside",
    scene:
      "an outdoor scene in soft natural daylight: the product on a stone or wooden surface with green leaves and a softly blurred garden behind it",
  },
  {
    id: "flat-lay",
    label: "Flat lay",
    description: "Top-down styled arrangement",
    scene:
      "a top-down flat lay on a pastel surface, the product in the centre with a few simple matching props arranged neatly around it",
  },
  {
    id: "in-hand",
    label: "Held in hand",
    description: "Held by an AI model's hand",
    scene:
      "a close-up of the product held in the hand of an AI-generated model; show the hand and part of the arm, the face out of frame. The model is an invented person and must not resemble any real person or celebrity",
  },
  {
    id: "ad-banner",
    label: "Ad banner",
    description: "Empty space for your text",
    scene:
      "an ad banner background: a simple, softly lit gradient backdrop in colours that suit the product, the product placed in the lower part of the frame, and a large EMPTY area in the top third left free for headline text",
  },
] as const satisfies readonly ImagePreset[];

export type ImagePresetId = (typeof imagePresets)[number]["id"];

export const imagePresetIds = imagePresets.map((preset) => preset.id) as [
  ImagePresetId,
  ...ImagePresetId[],
];

/**
 * Image shapes. Sizes are what Seedream 4.5 is asked for: its custom sizes must be 1920–4096 px
 * per side or 2560×1440 to 4096×4096 pixels in total (fal API page, checked 2026-12-19).
 */
export const imageShapes = {
  "1:1": { label: "Square 1:1", width: 2048, height: 2048 },
  "4:5": { label: "Portrait 4:5", width: 1728, height: 2160 },
  "9:16": { label: "Story 9:16", width: 1440, height: 2560 },
} as const;

export type ImageShape = keyof typeof imageShapes;
export const imageShapeIds = Object.keys(imageShapes) as [ImageShape, ...ImageShape[]];

/** One product image set. Its price is the image model's `credits` (whole set). */
export const imageSet = {
  /** Images in a set, spread over the chosen scenes. */
  size: 4,
  /** Scenes per set (one model request each). */
  maxPresets: 4,
  /** Product photos sent as reference (the first ones, in the product's order). */
  referencePhotos: 3,
  /** Optional extra direction from the user. */
  notesMaxChars: 300,
} as const;

/** Background remove and upscale (one model request each, price = the model's `credits`). */
export const imageTools = {
  upscale: {
    factor: 2,
    /** Bigger sources are refused: they are big enough, and the price grows per megapixel. */
    maxInputSide: 2560,
  },
} as const;

/** "Animate this image": a short product video (Kling image-to-video, sound off). */
export const animateOptions = {
  /** Clip lengths offered; the model's `credits` buy `creditSeconds` seconds. */
  seconds: [5, 10] as const,
  creditSeconds: 5,
  prompt:
    "Slow, smooth cinematic camera push-in on the product, soft light sweeping across it, subtle natural movement in the background. Keep the product's shape, label and colours exactly the same. No text, no people appearing.",
} as const;

export type AnimateSeconds = (typeof animateOptions.seconds)[number];

/** The ad creative editor: export sizes (PNG) per format. */
export const creativeFormats = {
  "1:1": { label: "1:1 Feed", width: 1080, height: 1080 },
  "4:5": { label: "4:5 Feed", width: 1080, height: 1350 },
  "9:16": { label: "9:16 Story", width: 1080, height: 1920 },
} as const satisfies Record<ImageShape, { label: string; width: number; height: number }>;

/** Text limits in the editor (also checked by the server when a creative is saved). */
export const creativeLimits = {
  headline: 80,
  subline: 120,
  badge: 24,
  cta: 30,
} as const;

/** Badge ideas offered in the editor (the user's own offer only: never invented for them). */
export const badgeIdeas = ["New", "Bestseller", "Limited stock", "Diwali offer"] as const;

/** Gallery filters (in the address: ?show=…) and page size. */
export const galleryFilters = [
  { id: "all", label: "All" },
  { id: "scene", label: "Product shots" },
  { id: "edit", label: "Edits" },
  { id: "creative", label: "Creatives" },
  { id: "video", label: "Videos" },
] as const;

export type GalleryFilter = (typeof galleryFilters)[number]["id"];

export const galleryPageSize = 48;
