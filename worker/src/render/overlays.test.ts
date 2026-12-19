import { describe, expect, it } from "vitest";
import type { RenderTaskInput } from "@/lib/generation-inputs";
import type { Measure } from "./fonts";
import { adOverlay, endCardOverlay, pickLogos } from "./overlays";
import { planTimeline } from "./timeline";

// a stand-in for real font measuring: every letter is half the font size wide
const measure: Measure = (text, _face, size) => text.length * size * 0.5;

const asset = (key: string) => ({ key, url: key, seconds: null });
const input = (extra: Partial<RenderTaskInput> = {}): RenderTaskInput => ({
  version: 3,
  projectId: "p",
  variantId: "v",
  format: "9:16",
  formats: ["9:16"],
  segments: {
    hook: { voice: asset("hv"), presenter: asset("hp"), text: "Dry skin?", words: null },
    body: {
      voice: asset("bv"),
      presenter: asset("bp"),
      text: "Try this serum.",
      cta: "Shop now!",
      words: null,
    },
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
    const { ass, cues, emojis } = adOverlay(input(), timeline, size, measure);
    expect(cues.map((cue) => cue.text)).toEqual(["Dry skin?", "Try this serum.", "Shop now!"]);
    // bold pop: capitals, one word after the other (the newest pops in)
    expect(ass).toContain("}DRY");
    expect(ass).toMatch(/DRY \{\\fscx55\\fscy55\\t\(0,120,\\fscx100\\fscy100\)\}SKIN\?/);
    expect(ass).toContain(",Label,,0,0,0,,{\\an9\\pos(1015,269)}AI-generated");
    expect(ass).not.toContain(",Mark,");
    expect(emojis).toEqual([]);
  });

  it("leaves out the visible AI label when the ad switched it off", () => {
    const { ass } = adOverlay(input({ visibleAiLabel: false }), timeline, size, measure);
    expect(ass).not.toContain("AI-generated");
    expect(adOverlay(input({ visibleAiLabel: true }), timeline, size, measure).ass).toContain(
      "}AI-generated",
    );
  });

  it("times words by the transcript when there is one", () => {
    const heard = [
      { text: "Dry", start: 0.5, end: 0.8 },
      { text: "skin", start: 0.9, end: 1.4 },
    ];
    const withWords = input();
    withWords.segments.hook.words = heard;
    const [first] = adOverlay(withWords, timeline, size, measure).cues;
    expect(first.start).toBe(0.5);
    expect(first.words?.map((word) => word.start)).toEqual([0.5, 0.9]);
  });

  it("shows the user's edited lines as they are", () => {
    const cues = [{ text: "Fixed line", start: 0.2, end: 1.5 }];
    const result = adOverlay(
      input({ captions: { style: "minimal", cues } }),
      timeline,
      size,
      measure,
    );
    expect(result.cues).toBe(cues);
    expect(result.ass).toContain("Fixed line");
    expect(result.ass).not.toContain("Dry skin");
  });

  it("adds the trial watermark for the whole video, inside the safe zone", () => {
    const { ass } = adOverlay(
      input({ watermark: true, watermarkText: "Made with X · Free trial" }),
      timeline,
      size,
      measure,
    );
    expect(ass).toMatch(
      /Dialogue: 0,0:00:00\.00,0:00:08\.50,Mark,,0,0,0,,\{\\an8\\pos\(540,\d+\)\}Made with X · Free trial/,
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

  it("uses the ad's own end-card text before the kit's CTA", () => {
    const card = endCardOverlay(input({ endCardText: "Shop the Diwali sale" }), size, {
      duration: 2.5,
      hasLogo: true,
    });
    expect(card.ass).toContain("Shop the Diwali sale");
    expect(card.ass).not.toContain("Buy now");
    const blank = endCardOverlay(input({ endCardText: "  " }), size, {
      duration: 2.5,
      hasLogo: true,
    });
    expect(blank.ass).toContain("Buy now");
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
