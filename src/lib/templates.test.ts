import { describe, expect, it } from "vitest";
import { captionStyles, musicMoods } from "@config/ad-style";
import { CTA_MAX_LENGTH, toneIds } from "@config/brand-kit";
import { hookStyleIds } from "@config/hooks";
import { scriptLimits } from "@config/scripts";
import { adTemplates, templateById } from "@config/templates";
import { readAdDraft } from "./ad-draft";
import {
  homeTemplates,
  indiaToday,
  seasonInfo,
  templateDraft,
  trendingTemplates,
} from "./templates";

const byId = (id: string) => templateById(id)!;
const ids = (today: string) => trendingTemplates(today).map((item) => item.template.id);

describe("template recipes", () => {
  it("has the 17 templates, each with valid choices", () => {
    expect(adTemplates).toHaveLength(17);
    expect(new Set(adTemplates.map((template) => template.id)).size).toBe(17);
    for (const template of adTemplates) {
      expect(template.endCardText.length, template.id).toBeLessThanOrEqual(CTA_MAX_LENGTH);
      expect(template.hookStyles.every((style) => hookStyleIds.includes(style))).toBe(true);
      expect(toneIds).toContain(template.tone);
      expect(musicMoods.map((mood) => mood.id)).toContain(template.music);
      expect(captionStyles.map((style) => style.id)).toContain(template.captionStyle);
      expect(
        template.brollPrompts.every((prompt) => prompt.includes("exactly as in the photo")),
      ).toBe(true);
      expect(template.festival.length).toBeLessThanOrEqual(60);
      expect((template.offer ?? "").length).toBeLessThanOrEqual(scriptLimits.offerChars);
      expect(template.preview.video).toMatch(/^\/samples\/.+\.mp4$/);
    }
  });

  it("never makes claims in its own words", () => {
    const text = JSON.stringify(adTemplates).toLowerCase();
    for (const banned of ["clinically", "guaranteed", "cure", "% off", "only 3 left", "acne"]) {
      expect(text, banned).not.toContain(banned);
    }
  });

  it("prefills a draft that keeps every choice", () => {
    const draft = readAdDraft(templateDraft(byId("cod-available")));
    expect(draft.template).toBe("cod-available");
    expect(draft.music).toBe("upbeat");
    expect(draft.captionStyle).toBe("boxed");
    expect(draft.endCardText).toBe("Order now, pay on delivery");
    expect(draft.scriptSettings).toMatchObject({
      tone: "desi",
      hookStyles: ["problem-solution", "offer-urgency"],
      offer: "Cash on delivery available",
      festival: "",
    });
    expect(readAdDraft(templateDraft(byId("diwali-sale"))).scriptSettings.offer).toBe("");
  });
});

describe("trending now", () => {
  it("knows the date in India", () => {
    expect(indiaToday(new Date("2026-12-19T20:00:00Z"))).toBe("2026-12-20");
  });

  it("trends fixed festivals 30 days before, counting the days", () => {
    expect(seasonInfo(byId("christmas-sale"), "2026-12-19")).toEqual({
      trending: true,
      label: "In 6 days",
      daysAway: 6,
    });
    expect(seasonInfo(byId("independence-day-sale"), "2026-07-20")?.trending).toBe(true);
    expect(seasonInfo(byId("independence-day-sale"), "2026-07-10")?.trending).toBe(false);
    expect(seasonInfo(byId("christmas-sale"), "2026-12-26")?.label).toBe("On now");
    // after Christmas: next year's
    expect(seasonInfo(byId("christmas-sale"), "2026-12-29")).toMatchObject({
      trending: false,
      daysAway: 361,
    });
  });

  it("never counts the days for lunar festivals", () => {
    expect(seasonInfo(byId("diwali-sale"), "2026-10-15")).toEqual({
      trending: true,
      label: "Coming up",
      daysAway: 24,
    });
    expect(seasonInfo(byId("diwali-sale"), "2026-11-05")?.label).toBe("This week");
    // no dates listed after 2027: no season at all
    expect(seasonInfo(byId("diwali-sale"), "2028-01-01")).toBeNull();
  });

  it("handles seasons over New Year", () => {
    expect(seasonInfo(byId("wedding-season"), "2027-01-15")).toMatchObject({ label: "In season" });
    expect(seasonInfo(byId("wedding-season"), "2026-10-20")).toMatchObject({
      trending: true,
      label: "Starts soon",
      daysAway: 12,
    });
    expect(seasonInfo(byId("wedding-season"), "2026-06-01")?.trending).toBe(false);
    expect(seasonInfo(byId("new-launch"), "2026-06-01")).toBeNull();
  });

  it("lists festivals first, then seasons, and fills the home page", () => {
    expect(ids("2026-12-19")).toEqual(["christmas-sale", "wedding-season"]);
    expect(ids("2026-08-10")).toEqual(["independence-day-sale", "raksha-bandhan", "monsoon-sale"]);
    expect(homeTemplates("2026-12-19").map((template) => template.id)).toEqual([
      "christmas-sale",
      "wedding-season",
      "new-launch",
      "limited-stock",
    ]);
  });
});
