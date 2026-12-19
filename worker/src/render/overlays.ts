import { brandKitDefaults, type EndCardStyleId } from "@config/brand-kit";
import { displayWebsite, endCardLook } from "@/lib/brand-kit";
import type { RenderTaskInput } from "@/lib/generation-inputs";
import { captionCues, drawCaptions, type CaptionContext } from "./caption-styles";
import {
  alignWords,
  buildAss,
  estimateWordTimings,
  type AssLine,
  type AssStyle,
  type Cue,
} from "./captions";
import { faceFor, notoSans, type Measure } from "./fonts";
import { safeArea, type Size } from "./safe-zones";
import type { Timeline } from "./timeline";

// The two text layers of an ad, as ASS files (pure; tested in overlays.test.ts):
//   adOverlay()       captions (style from the wizard, words timed by the transcript), the trial
//                     watermark and the small "AI-generated" label, all inside the safe zone
//   endCardOverlay()  the end card's CTA button, website and Instagram (+ brand name without a
//                     logo), in the colours of endCardLook() — the same look as the brand-kit
//                     preview in the app.

/** The caption lines of the ad: the user's edited lines, else made from the timed words. */
export function captionLines(
  input: RenderTaskInput,
  timeline: Timeline,
  ctx: CaptionContext,
): Cue[] {
  if (input.captions.cues) return input.captions.cues;
  const { hook, body } = input.segments;
  const timed = (text: string, words: typeof hook.words, part: Timeline["hook"]) =>
    words
      ? alignWords(text, words, part.start, part.duration)
      : estimateWordTimings(text, part.start, part.duration);
  return captionCues(
    input.captions.style,
    [
      ...timed(hook.text, hook.words, timeline.hook),
      ...timed(`${body.text} ${body.cta}`, body.words, timeline.body),
    ],
    ctx,
  );
}

export function adOverlay(
  input: RenderTaskInput,
  timeline: Timeline,
  size: Size,
  measure: Measure,
) {
  const { width } = size;
  const safe = safeArea(size);
  const kit = input.brandKit;
  const ctx: CaptionContext = {
    size,
    fontId: kit?.font ?? brandKitDefaults.font,
    accent: kit?.colors.accent ?? brandKitDefaults.accentColor,
    measure,
  };
  const cues = captionLines(input, timeline, ctx);
  const captions = drawCaptions(input.captions.style, cues, ctx);

  const styles: AssStyle[] = [
    ...captions.styles,
    {
      name: "Mark",
      font: notoSans.family,
      size: width * 0.04,
      color: "#FFFFFF",
      alpha: 110,
      outline: 2,
      alignment: 8,
    },
    {
      name: "Label",
      font: notoSans.family,
      size: width * 0.026,
      color: "#FFFFFF",
      alpha: 60,
      outline: 2,
      alignment: 9,
    },
  ];
  const lines: AssLine[] = [...captions.lines];
  if (input.watermark && input.watermarkText) {
    // below the logo row, centred
    lines.push({
      style: "Mark",
      start: 0,
      end: timeline.total,
      pos: { x: width / 2, y: safe.top + width * 0.13 },
      align: 8,
      text: input.watermarkText,
    });
  }
  // the visible label (the wizard's switch; older tasks have none: shown)
  if (input.visibleAiLabel !== false) {
    lines.push({
      style: "Label",
      start: 0,
      end: timeline.total,
      pos: { x: safe.right, y: safe.top },
      align: 9,
      text: "AI-generated",
    });
  }
  return { ass: buildAss(size.width, size.height, styles, lines), cues, emojis: captions.emojis };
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

  // the brand's caption font for its name and the button (Noto Sans for Hindi-less fonts)
  const brandFace = faceFor(kit?.font ?? brandKitDefaults.font, kit?.name ?? "");
  // this ad's own end-card text (a template's, or typed in the wizard) before the kit's CTA
  const ctaText = input.endCardText?.trim() || kit?.ctaText || brandKitDefaults.ctaText;
  const ctaFace = faceFor(kit?.font ?? brandKitDefaults.font, ctaText);
  const styles: AssStyle[] = [
    {
      name: "Brand",
      font: brandFace.family,
      bold: brandFace.bold,
      size: width * 0.085,
      color: look.ink,
      outline: 0,
      alignment: 5,
    },
    {
      name: "Cta",
      font: ctaFace.family,
      bold: ctaFace.bold,
      size: width * 0.058,
      color: look.buttonInk,
      outline: width * 0.03, // the button's padding
      outlineColor: look.buttonBackground,
      borderStyle: 3,
      alignment: 5,
    },
    {
      name: "Link",
      font: notoSans.family,
      size: width * 0.038,
      color: look.ink,
      bold: false,
      outline: 0,
      alignment: 5,
    },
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
    text: ctaText,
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
