import "server-only";

import {
  animateOptions,
  creativeFormats,
  creativeLimits,
  imageSet,
  imageShapes,
  type AnimateSeconds,
  type ImagePresetId,
  type ImageShape,
} from "@config/images";
import {
  brollInput,
  cutoutInput,
  imageSetInput,
  studioEndpoints,
  upscaleInput,
} from "@/lib/generation-inputs";
import { scenePrompt, splitSet } from "@/lib/image-prompts";
import { deleteObject, getObject, getObjectInfo, getPublicUrl, uploadBuffer } from "@/lib/r2";
import { animateCredits, toolProblem, type StudioItem } from "@/lib/studio";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/types";
import { isUploadKeyOf, newUploadKey, sniffImageType, uploadKinds } from "@/lib/uploads";
import { CreditError, getBalance } from "@/server/credits";
import { failJob, JobError, prepareJob, submitJob } from "@/server/jobs";
import { checkText } from "@/server/moderation";
import { getEnabledModels, type CatalogModel } from "@/server/models";

// The image studio (/app/images). Every AI item is a `studio_images` row tied to its job:
//   prepareJob() (credits held) → rows saved with the job id → submitJob()
// and a trigger on jobs fills the rows in when the job ends (webhook or cron, exactly once;
// a failed job refunds itself). Prices are the models' `credits` (models table).
// Callers pass the workspace from getAppContext() (the user is a member of it).

type JobKind = Database["public"]["Enums"]["job_kind"];
type ItemInsert = Database["public"]["Tables"]["studio_images"]["Insert"];

export type ImageErrorCode =
  | "NOT_FOUND"
  | "NO_PHOTO"
  | "INVALID"
  | "BLOCKED"
  | "NOT_READY"
  | "NO_MODEL"
  | "NO_CREDITS"
  | "BUSY"
  | "TOO_BIG";

export class ImageError extends Error {
  readonly code: ImageErrorCode;
  constructor(code: ImageErrorCode, message: string) {
    super(message);
    this.name = "ImageError";
    this.code = code;
  }
}

const db = () => createSupabaseAdminClient();

const ITEM_COLUMNS =
  "id, workspace_id, product_id, kind, preset, aspect, status, storage_key, content_type, width, height, duration_seconds";

// ---------- prices ----------

export type StudioPrices = {
  /** A set of 4 images; null = the model is switched off. */
  set: number | null;
  cutout: number | null;
  upscale: number | null;
  /** A 5-second product video. */
  video: number | null;
};

const withEndpoint = (models: CatalogModel[], endpoint: string) =>
  models.find((model) => model.endpoint_id === endpoint) ?? null;

async function studioModels() {
  const [images, cutouts, upscalers, animations] = await Promise.all([
    getEnabledModels("image"),
    getEnabledModels("background_removal"),
    getEnabledModels("upscale"),
    getEnabledModels("animation"),
  ]);
  return {
    set: withEndpoint(images, studioEndpoints.imageSet),
    cutout: withEndpoint(cutouts, studioEndpoints.cutout),
    upscale: withEndpoint(upscalers, studioEndpoints.upscale),
    video: animations[0] ?? null,
  };
}

export async function getStudioPrices(): Promise<StudioPrices> {
  const models = await studioModels();
  return {
    set: models.set?.credits ?? null,
    cutout: models.cutout?.credits ?? null,
    upscale: models.upscale?.credits ?? null,
    video: models.video?.credits ?? null,
  };
}

const noModel = () =>
  new ImageError("NO_MODEL", "This tool is switched off right now. Please try again later.");

// ---------- starting jobs ----------

/** Credit and job errors in words for the user. */
function asImageError(cause: unknown): unknown {
  if (cause instanceof CreditError) {
    return new ImageError(
      "NO_CREDITS",
      cause.code === "INSUFFICIENT_CREDITS"
        ? "You don't have enough credits for this."
        : cause.message,
    );
  }
  if (cause instanceof JobError) {
    return new ImageError(cause.code === "BLOCKED" ? "BLOCKED" : "BUSY", cause.message);
  }
  return cause;
}

/** Holds the credits, saves the gallery rows, then sends the job. Returns the new rows' ids. */
async function startStudioJob(job: {
  workspaceId: string;
  kind: JobKind;
  model: CatalogModel;
  input: Record<string, unknown>;
  credits: number;
  /** How much of the model's unit it uses (images, seconds), for our cost estimate. */
  units?: number;
  items: Omit<ItemInsert, "workspace_id" | "job_id">[];
}) {
  let jobId: string;
  try {
    ({ jobId } = await prepareJob({
      workspaceId: job.workspaceId,
      kind: job.kind,
      modelId: job.model.id,
      input: job.input,
      credits: job.credits,
      units: job.units,
    }));
  } catch (cause) {
    throw asImageError(cause);
  }
  const { data, error } = await db()
    .from("studio_images")
    .insert(job.items.map((item) => ({ ...item, workspace_id: job.workspaceId, job_id: jobId })))
    .select("id");
  if (error) {
    await failJob(jobId, "Couldn't save the gallery items.");
    throw new Error(`Couldn't save the gallery items: ${error.message}`);
  }
  try {
    // if fal refuses, the job fails (credits refunded) and its rows show "failed"
    await submitJob(jobId);
  } catch (cause) {
    throw asImageError(cause);
  }
  return data.map((row) => row.id);
}

async function loadItem(workspaceId: string, imageId: string) {
  const { data } = await db()
    .from("studio_images")
    .select(ITEM_COLUMNS)
    .eq("id", imageId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (!data) throw new ImageError("NOT_FOUND", "This image doesn't exist any more.");
  return data;
}

function checkTool(item: StudioItem, tool: Parameters<typeof toolProblem>[1]) {
  const problem = toolProblem(item, tool);
  if (problem) throw new ImageError(item.status === "ready" ? "INVALID" : "NOT_READY", problem);
}

// ---------- product image sets ----------

export type ImageSetOrder = {
  workspaceId: string;
  userId: string;
  productId: string;
  presets: ImagePresetId[];
  shape: ImageShape;
  notes?: string;
};

/**
 * Starts a set of 4 images spread over 1–4 scenes (one job per scene), the product's photos
 * as references. Returns how many images were started (fewer than 4 only if credits ran out
 * half-way, e.g. two orders at once).
 */
export async function orderImageSet(order: ImageSetOrder) {
  const presets = [...new Set(order.presets)];
  if (presets.length < 1 || presets.length > imageSet.maxPresets) {
    throw new ImageError("INVALID", `Pick 1 to ${imageSet.maxPresets} scenes.`);
  }
  const notes = order.notes?.trim() ?? "";
  if (notes.length > imageSet.notesMaxChars) {
    throw new ImageError("INVALID", `Notes can be up to ${imageSet.notesMaxChars} characters.`);
  }

  const { data: product } = await db()
    .from("products")
    .select("id, name, brand, product_images(storage_key, sort_order)")
    .eq("id", order.productId)
    .eq("workspace_id", order.workspaceId)
    .order("sort_order", { referencedTable: "product_images" })
    .maybeSingle();
  if (!product) throw new ImageError("NOT_FOUND", "This product doesn't exist any more.");
  const photos = product.product_images.slice(0, imageSet.referencePhotos);
  if (photos.length === 0) {
    throw new ImageError("NO_PHOTO", "Add a photo of this product first: the AI copies it.");
  }

  const { set: model } = await studioModels();
  if (!model) throw noModel();
  if (notes) {
    const check = await checkText(
      notes,
      {
        surface: "image_notes",
        workspaceId: order.workspaceId,
        userId: order.userId,
        target: { table: "products", id: order.productId },
      },
      "These notes",
    );
    if (!check.allowed) throw new ImageError("BLOCKED", check.message);
  }
  if ((await getBalance(order.workspaceId)) < model.credits) {
    throw new ImageError("NO_CREDITS", "You don't have enough credits for this.");
  }

  const counts = splitSet(presets.length);
  // the set's price, split by image count (adds up exactly)
  const credits = counts.map((count) => Math.floor((model.credits * count) / imageSet.size));
  credits[0]! += model.credits - credits.reduce((sum, value) => sum + value, 0);
  const shape = imageShapes[order.shape];
  const setId = crypto.randomUUID();
  const imageUrls = photos.map((photo) => getPublicUrl(photo.storage_key));

  let started = 0;
  for (const [index, preset] of presets.entries()) {
    const count = counts[index]!;
    try {
      await startStudioJob({
        workspaceId: order.workspaceId,
        kind: "image",
        model,
        credits: credits[index]!,
        units: count,
        input: imageSetInput(model.endpoint_id, {
          prompt: scenePrompt(preset, product, notes),
          imageUrls,
          count,
          width: shape.width,
          height: shape.height,
        }),
        items: Array.from({ length: count }, (_, position) => ({
          kind: "scene",
          preset,
          aspect: order.shape,
          position,
          set_id: setId,
          product_id: product.id,
          created_by: order.userId,
        })),
      });
      started += count;
    } catch (cause) {
      if (started === 0) throw cause;
      console.error(`Image set ${setId}: scene ${preset} not started`, cause);
      break;
    }
  }
  return { setId, started };
}

// ---------- tools: background remove, upscale, animate ----------

/** Background removal or a 2× upscale of a gallery image (one job, one new item). */
export async function runImageTool(request: {
  workspaceId: string;
  userId: string;
  imageId: string;
  tool: "cutout" | "upscale";
}) {
  const item = await loadItem(request.workspaceId, request.imageId);
  checkTool(item, request.tool);
  const model = (await studioModels())[request.tool];
  if (!model) throw noModel();
  const imageUrl = getPublicUrl(item.storage_key!);
  const input =
    request.tool === "cutout"
      ? cutoutInput(model.endpoint_id, { imageUrl })
      : upscaleInput(model.endpoint_id, {
          imageUrl,
          factor: 2,
          // cutouts are transparent PNGs: keep them PNG
          png: item.content_type === "image/png",
        });
  const [id] = await startStudioJob({
    workspaceId: request.workspaceId,
    kind: "image",
    model,
    credits: model.credits,
    input,
    items: [
      {
        kind: request.tool,
        aspect: item.aspect,
        product_id: item.product_id,
        source_image_id: item.id,
        created_by: request.userId,
      },
    ],
  });
  return { imageId: id! };
}

/** "Animate this image": a short product video (Kling image-to-video, no sound). */
export async function animateImage(request: {
  workspaceId: string;
  userId: string;
  imageId: string;
  seconds: AnimateSeconds;
}) {
  if (!(animateOptions.seconds as readonly number[]).includes(request.seconds)) {
    throw new ImageError("INVALID", "Pick a video length.");
  }
  const item = await loadItem(request.workspaceId, request.imageId);
  checkTool(item, "animate");
  const { video: model } = await studioModels();
  if (!model) throw noModel();
  const [id] = await startStudioJob({
    workspaceId: request.workspaceId,
    kind: "broll",
    model,
    credits: animateCredits(model.credits, request.seconds),
    units: request.seconds,
    input: brollInput(model.endpoint_id, {
      imageUrl: getPublicUrl(item.storage_key!),
      prompt: animateOptions.prompt,
      seconds: request.seconds,
    }),
    items: [
      {
        kind: "video",
        aspect: item.aspect,
        product_id: item.product_id,
        source_image_id: item.id,
        created_by: request.userId,
      },
    ],
  });
  return { imageId: id! };
}

// ---------- use as B-roll (copy into the product's photos) ----------

/** Checks an image can become a product photo; returns its product. */
export async function brollSource(workspaceId: string, imageId: string) {
  const item = await loadItem(workspaceId, imageId);
  checkTool(item, "broll");
  if (!item.product_id) {
    throw new ImageError("INVALID", "This image isn't linked to a product.");
  }
  return { item, productId: item.product_id };
}

/**
 * Copies the image into the workspace's product photos folder (a separate file: deleting it
 * from the gallery keeps the product photo). Returns the new key; the caller saves the photo
 * (src/app/(dashboard)/app/products/actions.ts → addPhotoFromGallery).
 */
export async function copyToProductPhotos(
  workspaceId: string,
  item: { storage_key: string | null },
) {
  const object = await getObject(item.storage_key!);
  if (object.size !== null && object.size > uploadKinds.productPhoto.maxBytes) {
    throw new ImageError("TOO_BIG", "This image is too big for a product photo (over 10 MB).");
  }
  const bytes = new Uint8Array(await new Response(object.stream).arrayBuffer());
  const type = sniffImageType(bytes);
  if (!type) throw new ImageError("INVALID", "This file isn't a JPG, PNG or WebP image.");
  if (bytes.byteLength > uploadKinds.productPhoto.maxBytes) {
    throw new ImageError("TOO_BIG", "This image is too big for a product photo (over 10 MB).");
  }
  const key = newUploadKey(workspaceId, "productPhoto", type);
  await uploadBuffer(key, bytes, { aiGenerated: true, contentType: type });
  return key;
}

// ---------- creatives from the editor ----------

export type CreativeSave = {
  workspaceId: string;
  userId: string;
  sourceImageId: string;
  /** The PNG the browser uploaded (kind "creative"). */
  key: string;
  shape: ImageShape;
  /** The words on it (checked like any text we publish). */
  texts: Partial<Record<keyof typeof creativeLimits, string>>;
};

/** Saves an exported ad creative in the gallery (no AI, no credits). */
export async function saveCreative(save: CreativeSave) {
  if (!isUploadKeyOf(save.key, save.workspaceId, "creative")) {
    throw new ImageError("INVALID", "This upload doesn't belong to your workspace.");
  }
  const texts = Object.entries(save.texts) as [keyof typeof creativeLimits, string][];
  const tooLong = texts.some(([field, text]) => text.length > (creativeLimits[field] ?? 0));
  const info = await getObjectInfo(save.key);
  const fail = async (error: ImageError) => {
    await deleteObject(save.key).catch((cause) => console.error("Creative not deleted:", cause));
    return error;
  };
  if (!info || info.contentType !== "image/png" || tooLong) {
    throw await fail(new ImageError("INVALID", "This creative couldn't be saved."));
  }
  const source = await loadItem(save.workspaceId, save.sourceImageId).catch(() => null);
  if (!source || source.kind === "video") {
    throw await fail(new ImageError("NOT_FOUND", "The image it was made from is gone."));
  }
  const words = texts
    .map(([, text]) => text.trim())
    .filter(Boolean)
    .join("\n");
  if (words) {
    const check = await checkText(words, {
      surface: "creative_text",
      workspaceId: save.workspaceId,
      userId: save.userId,
      target: { table: "studio_images", id: save.sourceImageId },
    });
    if (!check.allowed) throw await fail(new ImageError("BLOCKED", check.message));
  }
  const size = creativeFormats[save.shape];
  const { data, error } = await db()
    .from("studio_images")
    .insert({
      workspace_id: save.workspaceId,
      kind: "creative",
      status: "ready",
      storage_key: save.key,
      content_type: "image/png",
      aspect: save.shape,
      width: size.width,
      height: size.height,
      product_id: source.product_id,
      source_image_id: source.id,
      created_by: save.userId,
      ready_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) throw await fail(new ImageError("INVALID", "This creative couldn't be saved."));
  return { imageId: data.id };
}

// ---------- delete ----------

/** Deletes a gallery item and its file. Refused while it is being made. */
export async function deleteStudioImage(workspaceId: string, imageId: string) {
  const item = await loadItem(workspaceId, imageId);
  if (item.status === "generating") {
    throw new ImageError("BUSY", "This is still being made. Delete it when it's done.");
  }
  const { error } = await db()
    .from("studio_images")
    .delete()
    .eq("id", item.id)
    .eq("workspace_id", workspaceId);
  if (error) throw new Error(`Couldn't delete image ${item.id}: ${error.message}`);
  // the job keeps its record (credit history); only the file goes
  if (item.storage_key) {
    await deleteObject(item.storage_key).catch((cause) =>
      console.error(`Image ${item.id}: file not deleted`, cause),
    );
  }
}
