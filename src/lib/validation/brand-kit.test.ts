import { describe, expect, it } from "vitest";
import { brandKitDefaults } from "@config/brand-kit";
import { brandKitErrors, brandKitSchema, type BrandKitInput } from "./brand-kit";

const valid: BrandKitInput = { ...brandKitDefaults, website: "", instagram: "" };
const parse = (change: Partial<BrandKitInput>) => brandKitSchema.safeParse({ ...valid, ...change });

describe("brandKitSchema", () => {
  it("accepts the defaults, with empty website and Instagram saved as null", () => {
    expect(parse({}).data).toMatchObject({ website: null, instagram: null, font: "poppins" });
  });

  it("cleans up colours, websites and Instagram handles", () => {
    expect(parse({ primaryColor: "#ff5a1f" }).data?.primaryColor).toBe("#FF5A1F");
    expect(parse({ website: " glowlabs.in " }).data?.website).toBe("https://glowlabs.in");
    expect(parse({ website: "http://Shop.GlowLabs.in/new/" }).data?.website).toBe(
      "http://shop.glowlabs.in/new",
    );
    for (const typed of ["@glow.labs", "glow.labs", "https://www.instagram.com/glow.labs/"]) {
      expect(parse({ instagram: typed }).data?.instagram).toBe("glow.labs");
    }
  });

  it("explains what is wrong", () => {
    const result = parse({
      name: " ",
      accentColor: "yellow",
      ctaText: "x".repeat(31),
      website: "not a site",
      instagram: "glow labs!",
    });
    expect(result.success).toBe(false);
    expect(brandKitErrors(result.error!)).toEqual({
      name: "Please name this brand kit.",
      accentColor: "Use a colour code like #FF5A1F for the accent colour.",
      ctaText: "Please keep the button text under 30 characters.",
      website: "Enter a website like glowlabs.in.",
      instagram: "Instagram handles use letters, numbers, . and _ (max 30).",
    });
  });

  it("only allows the curated fonts, tones and end-card styles", () => {
    expect(parse({ font: "comic-sans" as "poppins" }).success).toBe(false);
    expect(parse({ tone: "sarcastic" as "fun" }).success).toBe(false);
    expect(parse({ endCardStyle: "neon" as "minimal" }).success).toBe(false);
  });
});
