import { describe, expect, it } from "vitest";
import type { RenderTaskInput } from "@/lib/generation-inputs";
import { adOverlay, endCardOverlay, pickLogos } from "./overlays";
import { planTimeline } from "./timeline";

const asset = (key: string) => ({ key, url: key, seconds: null });
const input = (extra: Partial<RenderTaskInput> = {}): RenderTaskInput => ({
  version: 1,
  projectId: "p",
  variantId: "v",
  format: "9:16",
  formats: ["9:16"],
  segments: {
    hook: { voice: asset("hv"), presenter: asset("hp"), text: "Dry skin?" },
    body: { voice: asset("bv"), presenter: asset("bp"), text: "Try this serum.", cta: "Shop now!" },
  },
  broll: [],
  language: "english",
  captions: { style: "bold-pop" },
  music: "upbeat",
  endCard: true,
  brandKit: {
    name: "Glow Labs",
    logoKey: "logo-light.png",
    logoDarkKey: "logo-dark.png",
    colors: { primary: "#7C3AED", secondary: "#06B6D4", accent: "#FACC15" },
    font: "poppins",
    ctaText: "Buy now",
    endCardStyle: "gradient",
    website: "https://www.glowlabs.in/",
    instagram: "@glowlabs",
  },
  watermark: false,
  watermarkText: null,
  aiLabel: true,
  targetSeconds: 15,
  ...extra,
});
const size = { width: 1080, height: 1920 };
const timeline = planTimeline({ hook: 2, body: 4, broll: [], endCard: true });

describe("adOverlay", () => {
  it("has captions for hook + body + CTA and the AI label, no watermark when not a trial", () => {
    const ass = adOverlay(input(), timeline, size);
    expect(ass).toContain(",Caption,,0,0,0,,Dry skin?");
    expect(ass).toContain("Shop now!");
    expect(ass).toContain(",Label,,0,0,0,,AI-generated");
    expect(ass).not.toContain(",Mark,");
  });

  it("adds the trial watermark for the whole video", () => {
    const ass = adOverlay(
      input({ watermark: true, watermarkText: "Made with X · Free trial" }),
      timeline,
      size,
    );
    expect(ass).toContain(
      "Dialogue: 0,0:00:00.00,0:00:08.50,Mark,,0,0,0,,Made with X · Free trial",
    );
  });
});

describe("endCardOverlay / pickLogos", () => {
  it("uses the brand kit's gradient, CTA and links", () => {
    const card = endCardOverlay(input(), size, { duration: 2.5, hasLogo: true });
    expect(card.background).toEqual({ kind: "gradient", from: "#7C3AED", to: "#06B6D4" });
    expect(card.ass).toContain("Buy now");
    expect(card.ass).toContain("glowlabs.in");
    expect(card.ass).toContain("@glowlabs");
    expect(card.ass).not.toContain("Glow Labs"); // the logo shows the brand
  });

  it("falls back to the default kit and shows the name without a logo", () => {
    expect(
      endCardOverlay(input({ brandKit: null }), size, { duration: 2.5, hasLogo: false }).background,
    ).toEqual({
      kind: "solid",
      color: "#0B0B0F",
    });
    const light = input();
    light.brandKit = { ...light.brandKit!, endCardStyle: "light" };
    const card = endCardOverlay(light, size, { duration: 2.5, hasLogo: false });
    expect(card.background).toEqual({ kind: "solid", color: "#FFFFFF" });
    expect(card.ass).toContain("Glow Labs");
  });

  it("picks the logo for dark video in the corner and the one that suits the end card", () => {
    expect(pickLogos(input())).toEqual({ corner: "logo-dark.png", endCard: "logo-dark.png" });
    const light = input();
    light.brandKit = { ...light.brandKit!, endCardStyle: "light" };
    expect(pickLogos(light).endCard).toBe("logo-light.png");
    expect(pickLogos(input({ endCard: false })).endCard).toBeNull();
    expect(pickLogos(input({ brandKit: null }))).toEqual({ corner: null, endCard: null });
  });
});
