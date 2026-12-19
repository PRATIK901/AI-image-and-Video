import {
  animateOptions,
  imageShapes,
  imageTools,
  type GalleryFilter,
  galleryFilters,
} from "@config/images";
import { presetOf } from "@/lib/image-prompts";
import { fileSlug } from "@/lib/ab-pack";
import type { Database } from "@/lib/supabase/types";

// Gallery items of the image studio: names, labels, file names, which tools fit an item.
// Pure (tested in studio.test.ts); used by the server, the download route and the browser.

export type StudioKind = "scene" | "cutout" | "upscale" | "video" | "creative";
export type StudioStatus = "generating" | "ready" | "failed";
export type StudioTool = "cutout" | "upscale" | "animate" | "broll" | "creative";

export type StudioItem = Pick<
  Database["public"]["Tables"]["studio_images"]["Row"],
  "id" | "kind" | "preset" | "aspect" | "status" | "content_type" | "width" | "height"
> & { duration_seconds?: number | null };

/** Which kinds a gallery filter shows. */
export const filterKinds: Record<GalleryFilter, StudioKind[] | null> = {
  all: null,
  scene: ["scene"],
  edit: ["cutout", "upscale"],
  creative: ["creative"],
  video: ["video"],
};

/** The gallery filter in the address (?show=…), "all" for anything unknown. */
export function readGalleryFilter(value: string | string[] | undefined): GalleryFilter {
  const text = Array.isArray(value) ? value[0] : value;
  return galleryFilters.find((filter) => filter.id === text)?.id ?? "all";
}

/** Credits for a product video of `seconds` (the model's credits buy 5 seconds). */
export const animateCredits = (modelCredits: number, seconds: number) =>
  Math.ceil((modelCredits * seconds) / animateOptions.creditSeconds);

/** "Studio white", "Background removed", "Ad creative 4:5", "Product video 5s". */
export function studioLabel(item: StudioItem) {
  switch (item.kind) {
    case "scene":
      return item.preset
        ? presetOf(item.preset as Parameters<typeof presetOf>[0]).label
        : "Product shot";
    case "cutout":
      return "Background removed";
    case "upscale":
      return `Upscaled ${imageTools.upscale.factor}×`;
    case "creative":
      return item.aspect ? `Ad creative ${item.aspect}` : "Ad creative";
    case "video":
      return item.duration_seconds
        ? `Product video ${Math.round(item.duration_seconds)}s`
        : "Product video";
  }
}

const extensionOf = (contentType: string | null) =>
  contentType === "image/png"
    ? "png"
    : contentType === "image/webp"
      ? "webp"
      : contentType?.startsWith("video/")
        ? "mp4"
        : "jpg";

/** Download name, e.g. glow-serum_studio-white_3f9a1c2b.jpg. */
export function studioFileName(item: StudioItem & { productName?: string | null }) {
  const what = item.kind === "scene" ? (item.preset ?? "scene") : item.kind;
  const parts = [
    fileSlug(item.productName ?? "image"),
    what,
    ...(item.kind === "creative" && item.aspect ? [item.aspect.replace(":", "x")] : []),
    item.id.slice(0, 8),
  ];
  return `${parts.join("_")}.${extensionOf(item.content_type)}`;
}

/** The download link of a gallery item (named file, AI note inside: /api/images/<id>/download). */
export const imageDownloadHref = (imageId: string) =>
  `/api/images/${encodeURIComponent(imageId)}/download`;

export const isVideoItem = (item: Pick<StudioItem, "kind">) => item.kind === "video";

/**
 * Why `tool` can't be used on this item right now, or null if it can. Animate needs a start
 * image of at least 300 px with a shape between 0.4 and 2.5 (Kling); upscale refuses big ones.
 */
export function toolProblem(item: StudioItem, tool: StudioTool): string | null {
  if (item.status !== "ready") return "This item isn't ready yet.";
  if (item.kind === "video") return "This works on images only.";
  if (tool === "upscale") {
    if (item.kind === "upscale") return "This image is already upscaled.";
    const side = Math.max(item.width ?? 0, item.height ?? 0);
    if (side > imageTools.upscale.maxInputSide) {
      return `This image is already big (${side} px); upscaling works up to ${imageTools.upscale.maxInputSide} px.`;
    }
  }
  if (tool === "cutout" && item.kind === "cutout") return "The background is already removed.";
  if (tool === "animate" && item.width && item.height) {
    const ratio = item.width / item.height;
    if (Math.min(item.width, item.height) < 300) return "This image is too small to animate.";
    if (ratio < 0.4 || ratio > 2.5) return "This image is too tall or too wide to animate.";
  }
  if (tool === "broll" && item.kind === "creative") {
    return "Ad creatives have text on them: use a product shot as B-roll.";
  }
  return null;
}

/** The shape (1:1, 4:5, 9:16) closest to an image's size, for the editor's first format. */
export function closestShape(width: number | null, height: number | null) {
  if (!width || !height) return "1:1" as const;
  const ratio = width / height;
  const shapes = Object.entries(imageShapes) as [
    keyof typeof imageShapes,
    { width: number; height: number },
  ][];
  return shapes.reduce(
    (best, [id, shape]) => {
      const distance = Math.abs(Math.log(ratio / (shape.width / shape.height)));
      return distance < best.distance ? { id, distance } : best;
    },
    { id: "1:1" as keyof typeof imageShapes, distance: Infinity },
  ).id;
}
