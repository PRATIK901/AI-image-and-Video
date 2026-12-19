import {
  Anton,
  Baloo_2,
  Hind,
  Montserrat,
  Mukta,
  Playfair_Display,
  Poppins,
  Rozha_One,
} from "next/font/google";
import type { CaptionFontId } from "@config/brand-kit";

// The curated caption fonts (config/brand-kit.ts), for the brand-kit editor and its preview.
// next/font serves them from our own site. preload: false = only downloaded when the
// brand-kit page shows them. Latin letters only here (the preview captions are English or
// Hinglish); add "devanagari" to `subsets` when the preview shows Hindi script.

const poppins = Poppins({ weight: "700", subsets: ["latin"], preload: false });
const montserrat = Montserrat({ weight: "800", subsets: ["latin"], preload: false });
const anton = Anton({ weight: "400", subsets: ["latin"], preload: false });
const baloo2 = Baloo_2({ weight: "700", subsets: ["latin"], preload: false });
const mukta = Mukta({ weight: "700", subsets: ["latin"], preload: false });
const hind = Hind({ weight: "700", subsets: ["latin"], preload: false });
const rozhaOne = Rozha_One({ weight: "400", subsets: ["latin"], preload: false });
const playfairDisplay = Playfair_Display({ weight: "700", subsets: ["latin"], preload: false });

/** CSS class that sets the font, by font id. */
export const captionFontClass: Record<CaptionFontId, string> = {
  poppins: poppins.className,
  montserrat: montserrat.className,
  anton: anton.className,
  "baloo-2": baloo2.className,
  mukta: mukta.className,
  hind: hind.className,
  "rozha-one": rozhaOne.className,
  "playfair-display": playfairDisplay.className,
};

/** CSS font family by font id (for drawing on a canvas, e.g. the ad creative maker). */
export const captionFontFamily: Record<CaptionFontId, string> = {
  poppins: poppins.style.fontFamily,
  montserrat: montserrat.style.fontFamily,
  anton: anton.style.fontFamily,
  "baloo-2": baloo2.style.fontFamily,
  mukta: mukta.style.fontFamily,
  hind: hind.style.fontFamily,
  "rozha-one": rozhaOne.style.fontFamily,
  "playfair-display": playfairDisplay.style.fontFamily,
};
