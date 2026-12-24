import { describe, expect, it } from "vitest";
import { endCardInk } from "@config/brand-kit";
import { captionHighlight, displayWebsite, endCardKitTexts, endCardLook } from "./brand-kit";

const colors = { primary: "#1E1B4B", secondary: "#06B6D4", accent: "#FACC15" };

describe("endCardLook", () => {
  it("minimal: dark background, logo for dark backgrounds, accent button", () => {
    expect(endCardLook("minimal", colors)).toEqual({
      background: endCardInk.dark,
      ink: endCardInk.light,
      logo: "dark",
      buttonBackground: "#FACC15",
      buttonInk: endCardInk.dark,
    });
  });

  it("light: white background, normal logo, button in the main colour", () => {
    expect(endCardLook("light", colors)).toMatchObject({
      background: endCardInk.light,
      ink: endCardInk.dark,
      logo: "light",
      buttonBackground: "#1E1B4B",
      buttonInk: endCardInk.light,
    });
  });

  it("bold: main colour background with readable text", () => {
    const light = endCardLook("bold", { ...colors, primary: "#FDE68A" });
    expect(light).toMatchObject({ background: "#FDE68A", ink: endCardInk.dark, logo: "light" });
    expect(endCardLook("bold", colors)).toMatchObject({ ink: endCardInk.light, logo: "dark" });
  });

  it("gradient: main colour into second colour", () => {
    expect(endCardLook("gradient", colors).background).toBe(
      "linear-gradient(160deg, #1E1B4B, #06B6D4)",
    );
  });

  it("swaps the button colour when the accent would vanish into the background", () => {
    const look = endCardLook("bold", { ...colors, primary: "#FACC15", accent: "#FACC16" });
    expect(look.buttonBackground).toBe(endCardInk.dark);
    expect(look.buttonInk).toBe(endCardInk.light);
  });
});

describe("captionHighlight", () => {
  it("uses readable text on the accent colour", () => {
    expect(captionHighlight("#FACC15")).toEqual({ background: "#FACC15", ink: endCardInk.dark });
    expect(captionHighlight("#7C3AED").ink).toBe(endCardInk.light);
  });
});

describe("displayWebsite", () => {
  it("drops https://, www. and the last slash", () => {
    expect(displayWebsite("https://www.glowlabs.in/shop/")).toBe("glowlabs.in/shop");
    expect(displayWebsite("http://glowlabs.in")).toBe("glowlabs.in");
  });
});

describe("endCardKitTexts", () => {
  it("lists every word of the kit that an end card can show", () => {
    const kit = {
      name: "Glow Labs",
      cta_text: "Order on WhatsApp",
      website_url: "https://glowlabs.in",
      instagram_handle: "glow.labs",
    };
    expect(endCardKitTexts(kit)).toEqual([
      "Glow Labs",
      "Order on WhatsApp",
      "https://glowlabs.in",
      "glow.labs",
    ]);
  });

  it("skips empty fields, and no kit means nothing to check", () => {
    expect(
      endCardKitTexts({ name: "Glow", cta_text: " ", website_url: null, instagram_handle: null }),
    ).toEqual(["Glow"]);
    expect(endCardKitTexts(undefined)).toEqual([]);
  });
});
