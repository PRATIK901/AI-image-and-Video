import { endCardInk, type EndCardStyleId } from "@config/brand-kit";
import { contrastRatio, readableOn } from "@/lib/palette";

// How a brand kit looks on an ad. Shared by the live preview in the editor and (later) the
// render worker, so both draw the same end card.

export type BrandColors = { primary: string; secondary: string; accent: string };

export type EndCardLook = {
  /** CSS background (a colour or a gradient). */
  background: string;
  /** Text colour on that background. */
  ink: string;
  /** Which logo to show: the one for light or for dark backgrounds. */
  logo: "light" | "dark";
  buttonBackground: string;
  buttonInk: string;
};

const inkOn = (background: string) => readableOn(background, endCardInk.light, endCardInk.dark);

/** Colours and logo of the end card for a style and the kit's colours. */
export function endCardLook(style: EndCardStyleId, colors: BrandColors): EndCardLook {
  const base = {
    minimal: { background: endCardInk.dark, solid: endCardInk.dark },
    light: { background: endCardInk.light, solid: endCardInk.light },
    bold: { background: colors.primary, solid: colors.primary },
    gradient: {
      background: `linear-gradient(160deg, ${colors.primary}, ${colors.secondary})`,
      solid: colors.primary,
    },
  }[style];
  const ink = inkOn(base.solid);

  // The button uses the accent colour, unless it would vanish into the background.
  const preferred = style === "light" ? colors.primary : colors.accent;
  const buttonBackground = contrastRatio(preferred, base.solid) >= 1.5 ? preferred : ink;

  return {
    background: base.background,
    ink,
    logo: ink === endCardInk.light ? "dark" : "light",
    buttonBackground,
    buttonInk: inkOn(buttonBackground),
  };
}

/** Caption highlight: the accent colour as a pill, with readable text on it. */
export function captionHighlight(accent: string) {
  return { background: accent, ink: inkOn(accent) };
}

/** "https://www.glowlabs.in/shop/" → "glowlabs.in/shop" (for the end card). */
export function displayWebsite(url: string) {
  return url
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/$/, "");
}

/** The kit's own words an end card can show (checked with the script before an ad starts). */
export function endCardKitTexts(
  kit:
    | {
        name: string;
        cta_text: string | null;
        website_url: string | null;
        instagram_handle: string | null;
      }
    | undefined,
): string[] {
  if (!kit) return [];
  return [kit.name, kit.cta_text, kit.website_url, kit.instagram_handle].filter(
    (text): text is string => Boolean(text?.trim()),
  );
}
