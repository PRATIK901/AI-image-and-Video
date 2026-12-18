import type { PresenterSetting, PresenterVibe } from "@config/presenters";
import type { LibraryPresenter } from "@/lib/presenter-filters";

// "Recommended for your product" on the wizard's presenter step: guesses the product's category
// from its words, then picks 3 presenters whose setting and vibe suit it, who suit the ad's
// language, mixing women and men. Pure (tested in presenter-recommend.test.ts).

export const productCategories = [
  {
    id: "beauty",
    label: "beauty & skincare",
    words: [
      "serum",
      "skin",
      "face",
      "cream",
      "moistur",
      "sunscreen",
      "spf",
      "lip",
      "makeup",
      "kajal",
      "hair",
      "shampoo",
      "beauty",
      "glow",
      "cleanser",
      "toner",
      "perfume",
      "fragrance",
    ],
    settings: ["casual_selfie", "studio"],
    vibes: ["premium", "friendly"],
  },
  {
    id: "fashion",
    label: "fashion",
    words: [
      "kurta",
      "saree",
      "dress",
      "shirt",
      "t-shirt",
      "jeans",
      "fashion",
      "wear",
      "shoe",
      "sneaker",
      "bag",
      "jewel",
      "earring",
      "watch",
      "ethnic",
      "cotton",
      "linen",
    ],
    settings: ["outdoor", "studio", "casual_selfie"],
    vibes: ["premium", "fun"],
  },
  {
    id: "food",
    label: "food & drinks",
    words: [
      "snack",
      "chips",
      "masala",
      "tea",
      "chai",
      "coffee",
      "spice",
      "food",
      "drink",
      "juice",
      "millet",
      "protein bar",
      "pickle",
      "ghee",
      "honey",
      "namkeen",
      "sweet",
      "chocolate",
    ],
    settings: ["kitchen", "casual_selfie"],
    vibes: ["homely", "friendly"],
  },
  {
    id: "fitness",
    label: "fitness & wellness",
    words: [
      "protein",
      "whey",
      "gym",
      "fitness",
      "workout",
      "yoga",
      "supplement",
      "vitamin",
      "shaker",
      "energy",
    ],
    settings: ["gym", "outdoor"],
    vibes: ["sporty", "energetic"],
  },
  {
    id: "gadgets",
    label: "gadgets & tech",
    words: [
      "earbud",
      "headphone",
      "speaker",
      "charger",
      "phone",
      "smartwatch",
      "bluetooth",
      "wireless",
      "gadget",
      "laptop",
      "power bank",
      "cable",
      "tech",
    ],
    settings: ["office", "casual_selfie", "studio"],
    vibes: ["energetic", "professional"],
  },
  {
    id: "home",
    label: "home & kitchen",
    words: [
      "kitchen",
      "cookware",
      "bottle",
      "home",
      "decor",
      "bedsheet",
      "cleaner",
      "storage",
      "candle",
      "mug",
      "pan",
    ],
    settings: ["kitchen", "casual_selfie"],
    vibes: ["homely", "calm"],
  },
] as const satisfies readonly {
  id: string;
  label: string;
  words: readonly string[];
  settings: readonly PresenterSetting[];
  vibes: readonly PresenterVibe[];
}[];

export type ProductCategory = (typeof productCategories)[number]["id"];

/** The category whose words appear most in the product's text, or null when none do. */
export function productCategory(text: string): ProductCategory | null {
  const words = text.toLowerCase();
  let best: { id: ProductCategory; hits: number } | null = null;
  for (const category of productCategories) {
    const hits = category.words.filter((word) => words.includes(word)).length;
    if (hits > 0 && (!best || hits > best.hits)) best = { id: category.id, hits };
  }
  return best?.id ?? null;
}

/**
 * Up to `count` presenters for the product: they must suit the ad language; then a matching
 * setting (+3), each matching vibe (+1) and an Indian presenter (+1, our main market) score
 * higher. Women and men are mixed; ties keep the library's order.
 */
export function recommendPresenters(
  presenters: LibraryPresenter[],
  options: { category: ProductCategory | null; language: string },
  count = 3,
) {
  const category = productCategories.find((item) => item.id === options.category);
  const scored = presenters
    .filter((presenter) => presenter.languages.includes(options.language))
    .map((presenter, order) => {
      let score = presenter.region === "india" ? 1 : 0;
      if (category) {
        if ((category.settings as readonly string[]).includes(presenter.setting ?? "")) score += 3;
        score += presenter.vibe.filter((vibe) =>
          (category.vibes as readonly string[]).includes(vibe),
        ).length;
      }
      return { presenter, score, order };
    })
    .sort((a, b) => b.score - a.score || a.order - b.order);

  const picked: LibraryPresenter[] = [];
  for (const { presenter } of scored) {
    if (picked.length === count) break;
    // the last slot goes to the other gender if all picks so far are the same
    const sameGender =
      picked.length > 0 && picked.every((item) => item.gender === presenter.gender);
    const otherExists = scored.some(
      (item) => item.presenter.gender !== presenter.gender && !picked.includes(item.presenter),
    );
    if (picked.length === count - 1 && sameGender && otherExists) continue;
    picked.push(presenter);
  }
  return picked;
}
