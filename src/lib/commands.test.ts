import { describe, expect, it } from "vitest";
import { findMatches, matchScore } from "@/lib/commands";

const items = [
  { label: "Create ad", keywords: "new video make" },
  { label: "My ads", keywords: "library videos" },
  { label: "Billing & credits", keywords: "buy top up" },
  { label: "Buy credits", keywords: "top up plan" },
];
const labels = (query: string) => findMatches(items, query).map((item) => item.label);

describe("findMatches", () => {
  it("keeps everything in order when nothing is typed", () => {
    expect(labels("  ")).toEqual(items.map((item) => item.label));
  });

  it("finds by the start of a word, in any order and any case", () => {
    expect(labels("AD")).toEqual(["Create ad", "My ads"]);
    expect(labels("ad cre")).toEqual(["Create ad"]);
  });

  it("puts a hit in the label before a hit in the keywords", () => {
    expect(labels("buy")).toEqual(["Buy credits", "Billing & credits"]);
  });

  it("needs every word to fit", () => {
    expect(labels("buy ads")).toEqual([]);
    expect(matchScore(items[0], "xyz")).toBe(0);
  });
});
