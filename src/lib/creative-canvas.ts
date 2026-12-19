import { endCardInk } from "@config/brand-kit";
import { creativeFormats, type ImageShape } from "@config/images";
import { readableOn } from "@/lib/palette";

// The ad creative maker's drawing: a background image (cover-cropped around a focus point) with
// headline, sub line, badge, CTA button and logo layers, and the "AI-generated" label that is
// always drawn. Positions are fractions of the canvas (layer centres), so a layout keeps its
// place when the format changes. Layout maths is pure (tested in creative-canvas.test.ts);
// drawCreative() only needs a 2D canvas context.

export type CreativeLayerId = "headline" | "subline" | "badge" | "cta" | "logo";

export type CreativeLayer = {
  on: boolean;
  /** Centre, 0–1 of the canvas width / height. */
  x: number;
  y: number;
  /** Size multiplier (1 = default). */
  size: number;
  /** Text colour (headline, sub line) or fill (badge, button). */
  color: string;
  text: string;
};

export type CreativeState = {
  shape: ImageShape;
  /** Which part of the image stays in view when it is cropped (0–1). */
  focus: { x: number; y: number };
  layers: Record<CreativeLayerId, CreativeLayer>;
};

export type CreativeAssets = {
  image: CanvasImageSource & { width: number; height: number };
  logo: (CanvasImageSource & { width: number; height: number }) | null;
  /** CSS font family for all text (the brand kit's font). */
  font: string;
};

export type LayerBox = { id: CreativeLayerId; x: number; y: number; w: number; h: number };

export const layerOrder: CreativeLayerId[] = ["headline", "subline", "badge", "cta", "logo"];

export const AI_LABEL = "AI-generated";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Where to draw an image so it covers the canvas, cropped around `focus`. */
export function coverRect(
  image: { width: number; height: number },
  canvas: { width: number; height: number },
  focus: { x: number; y: number },
) {
  const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
  const w = image.width * scale;
  const h = image.height * scale;
  return {
    x: -(w - canvas.width) * clamp(focus.x, 0, 1),
    y: -(h - canvas.height) * clamp(focus.y, 0, 1),
    w,
    h,
  };
}

/** Breaks text into lines no wider than `maxWidth` (a word longer than that gets its own line). */
export function wrapText(text: string, maxWidth: number, measure: (text: string) => number) {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure(next) > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** Keeps a box of w×h centred at (cx, cy) inside the canvas with a margin; returns its corner. */
export function placeBox(
  cx: number,
  cy: number,
  w: number,
  h: number,
  width: number,
  height: number,
) {
  const margin = width * 0.04;
  return {
    x: clamp(cx - w / 2, margin, Math.max(margin, width - margin - w)),
    y: clamp(cy - h / 2, margin, Math.max(margin, height - margin - h)),
  };
}

/** First layout of a creative (the editor fills in the texts and colours). */
export function defaultLayers(colors: {
  primary: string;
  accent: string;
}): CreativeState["layers"] {
  return {
    logo: { on: true, x: 0.14, y: 0.08, size: 1, color: "", text: "" },
    headline: { on: true, x: 0.5, y: 0.2, size: 1, color: endCardInk.light, text: "" },
    subline: { on: false, x: 0.5, y: 0.31, size: 1, color: endCardInk.light, text: "" },
    badge: { on: false, x: 0.82, y: 0.42, size: 1, color: colors.accent, text: "" },
    cta: { on: true, x: 0.5, y: 0.86, size: 1, color: colors.primary, text: "" },
  };
}

const withAlpha = (hex: string, alpha: number) => {
  const value = Number.parseInt(hex.slice(1, 7), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
};

/** Draws the whole creative at the canvas's size; returns each visible layer's box (for dragging). */
export function drawCreative(
  ctx: CanvasRenderingContext2D,
  state: CreativeState,
  assets: CreativeAssets,
): LayerBox[] {
  const { width, height } = ctx.canvas;
  const boxes: LayerBox[] = [];
  const font = (weight: number, px: number) => `${weight} ${Math.round(px)}px ${assets.font}`;
  const measure = (text: string) => ctx.measureText(text).width;

  ctx.clearRect(0, 0, width, height);
  const cover = coverRect(assets.image, { width, height }, state.focus);
  ctx.drawImage(assets.image, cover.x, cover.y, cover.w, cover.h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const textLayer = (id: "headline" | "subline", weight: number, base: number) => {
    const layer = state.layers[id];
    if (!layer.on || !layer.text.trim()) return;
    const px = width * base * layer.size;
    ctx.font = font(weight, px);
    const lines = wrapText(layer.text, width * 0.86, measure);
    const lineHeight = px * 1.15;
    const w = Math.max(...lines.map(measure));
    const h = lineHeight * lines.length;
    const box = placeBox(layer.x * width, layer.y * height, w, h, width, height);
    ctx.save();
    ctx.shadowColor = withAlpha(endCardInk.dark, 0.55);
    ctx.shadowBlur = px * 0.35;
    ctx.fillStyle = layer.color;
    lines.forEach((line, index) =>
      ctx.fillText(line, box.x + w / 2, box.y + lineHeight * (index + 0.5)),
    );
    ctx.restore();
    boxes.push({ id, x: box.x, y: box.y, w, h });
  };

  textLayer("headline", 800, 0.075);
  textLayer("subline", 600, 0.042);

  const badge = state.layers.badge;
  if (badge.on && badge.text.trim()) {
    const px = width * 0.036 * badge.size;
    ctx.font = font(800, px);
    const lines = wrapText(badge.text, width * 0.2 * badge.size, measure);
    const d = Math.max(width * 0.17 * badge.size, Math.max(...lines.map(measure)) + px * 1.6);
    const box = placeBox(badge.x * width, badge.y * height, d, d, width, height);
    ctx.fillStyle = badge.color;
    ctx.beginPath();
    ctx.arc(box.x + d / 2, box.y + d / 2, d / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = readableOn(badge.color, endCardInk.light, endCardInk.dark);
    const lineHeight = px * 1.1;
    lines.forEach((line, index) =>
      ctx.fillText(
        line,
        box.x + d / 2,
        box.y + d / 2 + lineHeight * (index - (lines.length - 1) / 2),
      ),
    );
    boxes.push({ id: "badge", x: box.x, y: box.y, w: d, h: d });
  }

  const cta = state.layers.cta;
  if (cta.on && cta.text.trim()) {
    const px = width * 0.04 * cta.size;
    ctx.font = font(700, px);
    const w = measure(cta.text) + px * 2.4;
    const h = px * 2.2;
    const box = placeBox(cta.x * width, cta.y * height, w, h, width, height);
    ctx.fillStyle = cta.color;
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = readableOn(cta.color, endCardInk.light, endCardInk.dark);
    ctx.fillText(cta.text, box.x + w / 2, box.y + h / 2);
    boxes.push({ id: "cta", x: box.x, y: box.y, w, h });
  }

  const logo = state.layers.logo;
  if (logo.on && assets.logo) {
    const h = width * 0.09 * logo.size;
    const w = (assets.logo.width / assets.logo.height) * h;
    const box = placeBox(logo.x * width, logo.y * height, w, h, width, height);
    ctx.drawImage(assets.logo, box.x, box.y, w, h);
    boxes.push({ id: "logo", x: box.x, y: box.y, w, h });
  }

  // the AI-generated label: always on, bottom-left, small (CLAUDE.md rule 5)
  const px = width * 0.022;
  ctx.font = font(600, px);
  const labelW = measure(AI_LABEL) + px * 1.4;
  const labelH = px * 1.9;
  const margin = width * 0.03;
  ctx.fillStyle = withAlpha(endCardInk.dark, 0.55);
  ctx.beginPath();
  ctx.roundRect(margin, height - margin - labelH, labelW, labelH, labelH / 2);
  ctx.fill();
  ctx.fillStyle = endCardInk.light;
  ctx.fillText(AI_LABEL, margin + labelW / 2, height - margin - labelH / 2);

  return boxes;
}

/** Export size of a format. */
export const exportSize = (shape: ImageShape) => creativeFormats[shape];
