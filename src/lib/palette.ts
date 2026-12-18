// Colour helpers for brand kits: find the main colours of a logo, and pick readable text.
// extractPalette() is plain maths (tested in palette.test.ts); paletteFromImage() runs it on an
// image in the browser.

type Rgb = [number, number, number];

const toHex = ([r, g, b]: Rgb) =>
  `#${[r, g, b].map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

export function hexToRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** 0 = grey, 1 = fully colourful (HSL saturation). */
function saturation([r, g, b]: Rgb) {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const lightness = (max + min) / 2;
  if (max === min) return 0;
  return (max - min) / (1 - Math.abs(2 * lightness - 1));
}

const distance = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * The main colours of an image, most important first, as "#RRGGBB".
 * `pixels` = RGBA bytes (canvas getImageData().data). Transparent pixels and the near-white
 * background of JPG logos are skipped; colourful colours come before greys and black; colours
 * that look almost the same are merged.
 */
export function extractPalette(pixels: ArrayLike<number>, maxColors = 6): string[] {
  // Group similar colours into buckets (16 levels per channel) and average each bucket.
  const buckets = new Map<number, { sum: Rgb; count: number }>();
  for (let index = 0; index + 3 < pixels.length; index += 4) {
    if (pixels[index + 3] < 128) continue; // transparent
    const rgb: Rgb = [pixels[index], pixels[index + 1], pixels[index + 2]];
    if (rgb.every((value) => value > 240)) continue; // white background
    const key = ((rgb[0] >> 4) << 8) | ((rgb[1] >> 4) << 4) | (rgb[2] >> 4);
    const bucket = buckets.get(key) ?? { sum: [0, 0, 0], count: 0 };
    rgb.forEach((value, channel) => (bucket.sum[channel] += value));
    bucket.count += 1;
    buckets.set(key, bucket);
  }

  const total = [...buckets.values()].reduce((sum, bucket) => sum + bucket.count, 0);
  const colors = [...buckets.values()]
    // ignore specks (anti-aliased edges): under 0.5% of the logo
    .filter((bucket) => bucket.count / total >= 0.005)
    .map((bucket) => ({
      rgb: bucket.sum.map((value) => value / bucket.count) as Rgb,
      count: bucket.count,
    }))
    .sort((a, b) => b.count - a.count);

  const picked: Rgb[] = [];
  for (const { rgb } of colors) {
    if (picked.every((other) => distance(rgb, other) >= 48)) picked.push(rgb);
  }
  const colourful = picked.filter((rgb) => saturation(rgb) >= 0.2);
  const neutral = picked.filter((rgb) => saturation(rgb) < 0.2);
  return [...colourful, ...neutral].slice(0, maxColors).map(toHex);
}

/** Relative luminance (WCAG): 0 = black, 1 = white. */
export function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colours: 1 (same) to 21 (black on white). */
export function contrastRatio(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Whichever of `light` / `dark` reads better on `background`. */
export function readableOn<T extends string>(background: string, light: T, dark: T): T {
  return contrastRatio(background, light) >= contrastRatio(background, dark) ? light : dark;
}

/**
 * Browser only: loads an image (a blob: URL or a file in our bucket, which allows this through
 * its CORS policy) and returns its palette. Throws if the image can't be read.
 */
export async function paletteFromImage(url: string, maxColors = 6): Promise<string[]> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.decoding = "async";
  // A copy the page already showed (without CORS) may be cached: ask for a fresh one.
  image.src = url.startsWith("blob:") ? url : `${url}${url.includes("?") ? "&" : "?"}palette=1`;
  await image.decode();

  // 96 px is plenty to find the main colours and keeps it fast.
  const scale = Math.min(1, 96 / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is not available.");
  context.drawImage(image, 0, 0, width, height);
  return extractPalette(context.getImageData(0, 0, width, height).data, maxColors);
}
