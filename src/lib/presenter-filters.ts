import type {
  PresenterAgeRange,
  PresenterGender,
  PresenterLanguage,
  PresenterRegion,
  PresenterSetting,
} from "@config/presenters";

// Filters of the presenter library (/app/presenters). Pure: used by PresenterBrowser, tested
// in presenter-filters.test.ts.

/** A presenter as the library shows it (file keys already turned into addresses). */
export type LibraryPresenter = {
  id: string;
  name: string;
  gender: string | null;
  ageRange: string | null;
  region: string | null;
  ethnicity: string | null;
  setting: string | null;
  vibe: string[];
  languages: string[];
  imageUrl: string | null;
  videoUrl: string | null;
};

export type PresenterFilters = {
  gender: PresenterGender | "all";
  age: PresenterAgeRange | "all";
  region: PresenterRegion | "all";
  setting: PresenterSetting | "all";
  language: PresenterLanguage | "all";
  favoritesOnly: boolean;
};

export const noFilters: PresenterFilters = {
  gender: "all",
  age: "all",
  region: "all",
  setting: "all",
  language: "all",
  favoritesOnly: false,
};

/** How many filters are switched on (for "Clear filters (2)"). */
export const activeFilterCount = (filters: PresenterFilters) =>
  Object.entries(filters).filter(([key, value]) =>
    key === "favoritesOnly" ? value === true : value !== "all",
  ).length;

/** The presenters that match every filter, in their original order. */
export function filterPresenters(
  presenters: LibraryPresenter[],
  filters: PresenterFilters,
  favorites: ReadonlySet<string>,
) {
  const matches = (wanted: string, value: string | null) => wanted === "all" || wanted === value;
  return presenters.filter(
    (presenter) =>
      matches(filters.gender, presenter.gender) &&
      matches(filters.age, presenter.ageRange) &&
      matches(filters.region, presenter.region) &&
      matches(filters.setting, presenter.setting) &&
      (filters.language === "all" || presenter.languages.includes(filters.language)) &&
      (!filters.favoritesOnly || favorites.has(presenter.id)),
  );
}
