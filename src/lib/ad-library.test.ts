import { describe, expect, it } from "vitest";
import {
  adFiltersQuery,
  adState,
  createdSince,
  filterValue,
  isFiltered,
  likePattern,
  readAdFilters,
} from "./ad-library";

const PRODUCT = "00000000-0000-4000-8000-0000000000a1";

describe("readAdFilters / adFiltersQuery", () => {
  it("reads the filters from the address, ignoring anything odd", () => {
    expect(readAdFilters({})).toEqual({ date: "all", q: "", sort: "newest", show: 24 });
    expect(
      readAdFilters({
        product: PRODUCT,
        language: "hinglish",
        tier: ["hd", "premium"],
        date: "30d",
        q: "  glow   serum ",
        sort: "name",
        show: "48",
      }),
    ).toEqual({
      product: PRODUCT,
      language: "hinglish",
      tier: "hd",
      date: "30d",
      q: "glow serum",
      sort: "name",
      show: 48,
    });
    expect(
      readAdFilters({
        product: "x",
        language: "fr",
        tier: "gold",
        date: "1y",
        sort: "?",
        show: "9999",
      }),
    ).toEqual({ date: "all", q: "", sort: "newest", show: 24 });
    expect(readAdFilters({ q: "x".repeat(200) }).q).toHaveLength(80);
  });

  it("writes short addresses that read back the same", () => {
    expect(adFiltersQuery(readAdFilters({}))).toBe("");
    const filters = readAdFilters({ tier: "hd", q: "50% off", sort: "oldest", show: "48" });
    expect(adFiltersQuery(filters)).toBe("tier=hd&q=50%25+off&sort=oldest&show=48");
    expect(readAdFilters(Object.fromEntries(new URLSearchParams(adFiltersQuery(filters))))).toEqual(
      filters,
    );
    expect(isFiltered(readAdFilters({}))).toBe(false);
    expect(isFiltered(readAdFilters({ date: "7d" }))).toBe(true);
  });
});

describe("search and dates", () => {
  it("matches the user's % _ \\ literally and quotes values for or()", () => {
    expect(likePattern("glow")).toBe("%glow%");
    expect(likePattern("50%_off\\")).toBe("%50\\%\\_off\\\\%");
    expect(filterValue('a, "b"')).toBe('"a, \\"b\\""');
    expect(filterValue(likePattern("1\\2"))).toBe('"%1\\\\\\\\2%"');
  });

  it("finds the start of a date range", () => {
    const now = new Date("2026-12-19T10:00:00Z");
    expect(createdSince("all", now)).toBeNull();
    expect(createdSince("7d", now)).toBe("2026-12-12T10:00:00.000Z");
  });
});

describe("adState", () => {
  it("shows rendering while anything is made, then a failure, else ready", () => {
    expect(adState(["ready", "rendering", "failed"])).toBe("rendering");
    expect(adState(["ready", "failed"])).toBe("failed");
    expect(adState(["ready", "ready"])).toBe("ready");
    expect(adState(["queued"])).toBe("rendering");
  });
});
