import { describe, expect, it } from "vitest";
import {
  activeFilterCount,
  filterPresenters,
  noFilters,
  type LibraryPresenter,
} from "./presenter-filters";

const presenter = (id: string, tags: Partial<LibraryPresenter>): LibraryPresenter => ({
  id,
  name: id,
  gender: "female",
  ageRange: "20s",
  region: "india",
  ethnicity: "South Indian",
  setting: "kitchen",
  vibe: [],
  languages: ["english", "hindi", "hinglish"],
  imageUrl: null,
  videoUrl: null,
  ...tags,
});

const meera = presenter("meera", {});
const arjun = presenter("arjun", { gender: "male", setting: "gym" });
const mei = presenter("mei", {
  region: "global",
  ageRange: "30s",
  setting: "studio",
  languages: ["english"],
});
const all = [meera, arjun, mei];
const none = new Set<string>();

describe("filterPresenters", () => {
  it("shows everyone without filters, in order", () => {
    expect(filterPresenters(all, noFilters, none)).toEqual(all);
  });

  it("combines filters", () => {
    expect(filterPresenters(all, { ...noFilters, gender: "female" }, none)).toEqual([meera, mei]);
    expect(
      filterPresenters(all, { ...noFilters, gender: "female", region: "global" }, none),
    ).toEqual([mei]);
    expect(filterPresenters(all, { ...noFilters, age: "30s" }, none)).toEqual([mei]);
    expect(filterPresenters(all, { ...noFilters, setting: "gym" }, none)).toEqual([arjun]);
  });

  it("filters by language suitability and favourites", () => {
    expect(filterPresenters(all, { ...noFilters, language: "hindi" }, none)).toEqual([
      meera,
      arjun,
    ]);
    expect(filterPresenters(all, { ...noFilters, favoritesOnly: true }, new Set(["mei"]))).toEqual([
      mei,
    ]);
    expect(filterPresenters(all, { ...noFilters, favoritesOnly: true }, none)).toEqual([]);
  });
});

describe("activeFilterCount", () => {
  it("counts filters that are switched on", () => {
    expect(activeFilterCount(noFilters)).toBe(0);
    expect(activeFilterCount({ ...noFilters, gender: "male", favoritesOnly: true })).toBe(2);
  });
});
