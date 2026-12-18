import { describe, expect, it } from "vitest";
import type { LibraryPresenter } from "./presenter-filters";
import { productCategory, recommendPresenters } from "./presenter-recommend";

const presenter = (id: string, tags: Partial<LibraryPresenter>): LibraryPresenter => ({
  id,
  name: id,
  gender: "female",
  ageRange: "20s",
  region: "india",
  ethnicity: "North Indian",
  setting: "studio",
  vibe: [],
  languages: ["english", "hindi", "hinglish"],
  imageUrl: null,
  videoUrl: null,
  ...tags,
});

describe("productCategory", () => {
  it("guesses the category from the product's words", () => {
    expect(productCategory("Vitamin C Face Serum for glowing skin")).toBe("beauty");
    expect(productCategory("Handblock cotton kurta, ethnic wear")).toBe("fashion");
    expect(productCategory("Peri peri masala chips, 150 g")).toBe("food");
    expect(productCategory("Wireless earbuds with 40h battery")).toBe("gadgets");
    expect(productCategory("Whey protein for gym workouts")).toBe("fitness");
    expect(productCategory("Something else entirely")).toBeNull();
  });
});

describe("recommendPresenters", () => {
  const library = [
    presenter("gym-man", { gender: "male", setting: "gym", vibe: ["sporty"] }),
    presenter("kitchen-woman", { setting: "kitchen", vibe: ["homely", "friendly"] }),
    presenter("kitchen-global", {
      region: "global",
      setting: "kitchen",
      vibe: ["homely"],
      languages: ["english"],
    }),
    presenter("selfie-woman", { setting: "casual_selfie", vibe: ["friendly"] }),
    presenter("kitchen-man", { gender: "male", setting: "kitchen", vibe: ["homely"] }),
  ];

  it("picks presenters whose setting and vibe suit the category", () => {
    const picks = recommendPresenters(library, { category: "food", language: "english" });
    expect(picks.map((item) => item.id)).toEqual(["kitchen-woman", "selfie-woman", "kitchen-man"]);
  });

  it("only picks presenters who suit the language", () => {
    const picks = recommendPresenters(library, { category: "food", language: "hindi" });
    expect(picks.map((item) => item.id)).not.toContain("kitchen-global");
  });

  it("mixes women and men when it can", () => {
    const women = [
      presenter("a", { setting: "kitchen", vibe: ["homely", "friendly"] }),
      presenter("b", { setting: "kitchen", vibe: ["homely", "friendly"] }),
      presenter("c", { setting: "kitchen", vibe: ["homely"] }),
      presenter("man", { gender: "male", setting: "office" }),
    ];
    const picks = recommendPresenters(women, { category: "food", language: "english" });
    expect(picks.map((item) => item.id)).toEqual(["a", "b", "man"]);
  });

  it("still recommends without a category, and returns fewer when the library is small", () => {
    expect(recommendPresenters(library, { category: null, language: "english" })).toHaveLength(3);
    expect(recommendPresenters([], { category: "beauty", language: "english" })).toEqual([]);
  });
});
