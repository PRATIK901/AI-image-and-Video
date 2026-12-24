"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { appHref } from "@config/app";
import {
  animateOptions,
  creativeLimits,
  imagePresetIds,
  imageSet,
  imageShapeIds,
  type AnimateSeconds,
} from "@config/images";
import { getAppContext } from "@/server/dashboard";
import { slowDownFor } from "@/server/rate-limit";
import {
  animateImage,
  deleteStudioImage,
  ImageError,
  orderImageSet,
  runImageTool,
  saveCreative,
} from "@/server/images";

// Server actions of the image studio (/app/images and the creative editor /app/images/<id>):
//   makeImageSet   a set of 4 product images (the image model's price)
//   applyTool        background remove / upscale of a gallery image (the tool model's price)
//   makeVideo      "Animate this image" → a short product video (price per 5 seconds)
//   saveCreativeImage   a PNG exported by the editor, into the gallery (free)
//   deleteImage    deletes a gallery item and its file
// ("Use as B-roll" copies an image into the product's photos: products/actions.ts.)
// They answer { ok } or { error, needsCredits? } (shown in the page), never throw for the user.

export type StudioActionResult =
  { ok: true; imageId?: string; started?: number } | { error: string; needsCredits?: boolean };

const uuid = z.uuid("This image doesn't exist any more.");

function failure(cause: unknown): StudioActionResult {
  if (cause instanceof ImageError) {
    return { error: cause.message, needsCredits: cause.code === "NO_CREDITS" };
  }
  console.error("Image studio action failed:", cause);
  return { error: "Something went wrong. Please try again." };
}

const done = (result: Omit<Extract<StudioActionResult, { ok: true }>, "ok">) => {
  revalidatePath(appHref("images"));
  return { ok: true as const, ...result };
};

const setSchema = z.object({
  productId: z.uuid("Pick a product."),
  presets: z
    .array(z.enum(imagePresetIds))
    .min(1, "Pick at least one scene.")
    .max(imageSet.maxPresets),
  shape: z.enum(imageShapeIds),
  notes: z.string().max(imageSet.notesMaxChars).optional(),
});

export async function makeImageSet(input: z.input<typeof setSchema>): Promise<StudioActionResult> {
  const parsed = setSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  const busy = await slowDownFor("generate");
  if (busy) return { error: busy };
  const { user, workspace } = await getAppContext();
  try {
    const { started } = await orderImageSet({
      workspaceId: workspace.id,
      userId: user.id,
      ...parsed.data,
    });
    return done({ started });
  } catch (cause) {
    return failure(cause);
  }
}

export async function applyTool(
  imageId: string,
  tool: "cutout" | "upscale",
): Promise<StudioActionResult> {
  const id = uuid.safeParse(imageId);
  if (!id.success || !["cutout", "upscale"].includes(tool)) return { error: "Unknown tool." };
  const busy = await slowDownFor("generate");
  if (busy) return { error: busy };
  const { user, workspace } = await getAppContext();
  try {
    const result = await runImageTool({
      workspaceId: workspace.id,
      userId: user.id,
      imageId: id.data,
      tool,
    });
    return done(result);
  } catch (cause) {
    return failure(cause);
  }
}

export async function makeVideo(imageId: string, seconds: number): Promise<StudioActionResult> {
  const id = uuid.safeParse(imageId);
  if (!id.success) return { error: "This image doesn't exist any more." };
  if (!(animateOptions.seconds as readonly number[]).includes(seconds)) {
    return { error: "Pick a video length." };
  }
  const busy = await slowDownFor("generate");
  if (busy) return { error: busy };
  const { user, workspace } = await getAppContext();
  try {
    const result = await animateImage({
      workspaceId: workspace.id,
      userId: user.id,
      imageId: id.data,
      seconds: seconds as AnimateSeconds,
    });
    return done(result);
  } catch (cause) {
    return failure(cause);
  }
}

const creativeSchema = z.object({
  sourceImageId: uuid,
  key: z.string().max(400),
  shape: z.enum(imageShapeIds),
  texts: z.object({
    headline: z.string().max(creativeLimits.headline).optional(),
    subline: z.string().max(creativeLimits.subline).optional(),
    badge: z.string().max(creativeLimits.badge).optional(),
    cta: z.string().max(creativeLimits.cta).optional(),
  }),
});

export async function saveCreativeImage(
  input: z.input<typeof creativeSchema>,
): Promise<StudioActionResult> {
  const parsed = creativeSchema.safeParse(input);
  if (!parsed.success) return { error: "This creative couldn't be saved." };
  // its words go through the text model's content check
  const busy = await slowDownFor("script");
  if (busy) return { error: busy };
  const { user, workspace } = await getAppContext();
  try {
    const result = await saveCreative({
      workspaceId: workspace.id,
      userId: user.id,
      ...parsed.data,
    });
    return done(result);
  } catch (cause) {
    return failure(cause);
  }
}

export async function deleteImage(imageId: string): Promise<StudioActionResult> {
  const id = uuid.safeParse(imageId);
  if (!id.success) return { error: "This image doesn't exist any more." };
  const { workspace } = await getAppContext();
  try {
    await deleteStudioImage(workspace.id, id.data);
    return done({});
  } catch (cause) {
    return failure(cause);
  }
}
