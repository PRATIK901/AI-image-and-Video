import { brandKitDefaults, type EndCardStyleId } from "@config/brand-kit";
import { displayWebsite, endCardLook } from "@/lib/brand-kit";
import type { RenderTaskInput } from "@/lib/generation-inputs";
import { buildAss, estimateWordTimings, groupCues, type AssLine, type AssStyle } from "./captions";
import type { Timeline } from "./timeline";

// The two text layers of an ad, as ASS files (pure; tested in overlays.test.ts):
//   adOverlay()       captions, the trial watermark and the small "AI-generated" label
//   endCardOverlay()  the end card's CTA button, website and Instagram (+ brand name without a
//                     logo), in the colours of endCardLook() — the same look as the brand-kit
//                     preview in the app.

type Size = { width: number; height: number };

/** Bottom margin of the captions: tall videos keep clear of the apps' buttons and text. */
const captionMargin = ({ width, height }: Size) =>
  Math.round(height * (height / width > 1.5 ? 0.22 : 0.1));

export function adOverlay(input: RenderTaskInput, timeline: Timeline, size: Size) {
  const { width, height } = size;
  const styles: AssStyle[] = [
    {
      name: "Caption",
      size: width * 0.072,
      color: "#FFFFFF",
      outline: width * 0.007,
      shadow: 2,
      alignment: 2,
      marginX: width * 0.08,
      marginV: captionMargin(size),
    },
    {
      name: "Mark",
      size: width * 0.04,
      color: "#FFFFFF",
      alpha: 110,
      outline: 2,
      alignment: 8,
      marginV: height * 0.12,
    },
    {
      name: "Label",
      size: width * 0.026,
      color: "#FFFFFF",
      alpha: 60,
      outline: 2,
      alignment: 9,
      marginX: width * 0.035,
      marginV: width * 0.035,
    },
  ];

  const { hook, body } = input.segments;
  const words = [
    ...estimateWordTimings(hook.text, timeline.hook.start, timeline.hook.duration),
    ...estimateWordTimings(`${body.text} ${body.cta}`, timeline.body.start, timeline.body.duration),
  ];
  const lines: AssLine[] = groupCues(words).map((cue) => ({
    style: "Caption",
    start: cue.start,
    end: cue.end,
    text: cue.text,
  }));
  if (input.watermark && input.watermarkText) {
    lines.push({ style: "Mark", start: 0, end: timeline.total, text: input.watermarkText });
  }
  if (input.aiLabel) {
    lines.push({ style: "Label", start: 0, end: timeline.total, text: "AI-generated" });
  }
  return buildAss(width, height, styles, lines);
}

/** The end card's colours: the brand kit's (or the default kit's) through endCardLook(). */
function lookOf(input: RenderTaskInput) {
  const kit = input.brandKit;
  return endCardLook((kit?.endCardStyle ?? brandKitDefaults.endCardStyle) as EndCardStyleId, {
    primary: kit?.colors.primary ?? brandKitDefaults.primaryColor,
    secondary: kit?.colors.secondary ?? brandKitDefaults.secondaryColor,
    accent: kit?.colors.accent ?? brandKitDefaults.accentColor,
  });
}

/**
 * Which logo files to use: in the corner over the video (usually darkish: the logo made for dark
 * backgrounds first), and on the end card (the one that suits its background).
 */
export function pickLogos(input: RenderTaskInput) {
  const kit = input.brandKit;
  if (!kit) return { corner: null, endCard: null };
  const forDark = kit.logoDarkKey ?? kit.logoKey;
  const forLight = kit.logoKey ?? kit.logoDarkKey;
  return {
    corner: forDark,
    endCard: input.endCard ? (lookOf(input).logo === "dark" ? forDark : forLight) : null,
  };
}

export type EndCardBackground =
  { kind: "solid"; color: string } | { kind: "gradient"; from: string; to: string };

/** Colours, logo choice and text layer of the end card. */
export function endCardOverlay(
  input: RenderTaskInput,
  size: Size,
  options: { duration: number; hasLogo: boolean },
) {
  const { width, height } = size;
  const kit = input.brandKit;
  const look = lookOf(input);
  const colors = look.background.match(/#[0-9a-f]{6}/gi) ?? [look.background];
  const background: EndCardBackground =
    colors.length >= 2
      ? { kind: "gradient", from: colors[0], to: colors[1] }
      : { kind: "solid", color: colors[0] };

  const styles: AssStyle[] = [
    { name: "Brand", size: width * 0.085, color: look.ink, outline: 0, alignment: 5 },
    {
      name: "Cta",
      size: width * 0.058,
      color: look.buttonInk,
      outline: width * 0.03, // the button's padding
      outlineColor: look.buttonBackground,
      borderStyle: 3,
      alignment: 5,
    },
    { name: "Link", size: width * 0.038, color: look.ink, bold: false, outline: 0, alignment: 5 },
  ];
  const end = options.duration;
  const lines: AssLine[] = [];
  if (!options.hasLogo && kit?.name) {
    lines.push({
      style: "Brand",
      start: 0,
      end,
      text: kit.name,
      pos: { x: width / 2, y: height * 0.38 },
      fadeMs: 250,
    });
  }
  lines.push({
    style: "Cta",
    start: 0.15,
    end,
    text: kit?.ctaText || brandKitDefaults.ctaText,
    pos: { x: width / 2, y: height * 0.58 },
    fadeMs: 250,
  });
  const links = [
    kit?.website ? displayWebsite(kit.website) : null,
    kit?.instagram ? `@${kit.instagram.replace(/^@/, "")}` : null,
  ].filter((link): link is string => Boolean(link));
  links.forEach((text, index) =>
    lines.push({
      style: "Link",
      start: 0.3,
      end,
      text,
      pos: { x: width / 2, y: height * (0.69 + index * 0.045) },
      fadeMs: 250,
    }),
  );

  return { background, ass: buildAss(width, height, styles, lines) };
}
