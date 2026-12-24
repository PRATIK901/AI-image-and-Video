"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { productLimits } from "@config/products";
import { moderationUnavailable } from "@/lib/moderation";
import { normalizeProductUrl } from "@/lib/product-url";
import { deleteObject, getObjectInfo, publicUrlOrNull } from "@/lib/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkUploadFile, isUploadKeyOf, type UploadedFile } from "@/lib/uploads";
import {
  productDetailsSchema,
  productSchema,
  type ProductDetailsForm,
  type ProductDetailsInput,
  type ProductInput,
} from "@/lib/validation/product";
import { track } from "@/server/analytics";
import { getAppContext } from "@/server/dashboard";
import { slowDownFor } from "@/server/rate-limit";
import { brollSource, copyToProductPhotos, ImageError } from "@/server/images";
import { summariseProduct } from "@/server/llm";
import { checkText } from "@/server/moderation";
import { copyImagesToR2, readProductPage } from "@/server/product-import";
import { SafeFetchError } from "@/server/safe-fetch";

// Products of the current workspace. Row Level Security already limits products to the user's
// workspaces; every action also checks the product is in the workspace they are working in.

type ActionResult = { error: string } | void;

/** What we could read from a page, to fill in the "Upload manually" form when import fails. */
export type ManualPrefill = ProductDetailsForm;

export type ImportResult = { productId: string } | { error: string; prefill?: ManualPrefill };
export type CreateResult = { productId: string } | { error: string };
export type AddedPhoto = { id: string; url: string | null };

const NOT_FOUND = "This product doesn't exist any more. Please reload the page.";

/** The product (if it is in the current workspace), plus the context and a database client. */
async function findProduct(productId: string) {
  const id = z.uuid().safeParse(productId);
  if (!id.success) return null;
  const context = await getAppContext();
  const supabase = await createSupabaseServerClient();
  const { data: product } = await supabase
    .from("products")
    .select("id")
    .eq("id", id.data)
    .eq("workspace_id", context.workspace.id)
    .maybeSingle();
  return product ? { product, context, supabase } : null;
}

type ProductWords = {
  name?: string | null;
  brand?: string | null;
  description?: string | null;
  benefits?: string[] | null;
  targetCustomer?: string | null;
  painPoints?: string[] | null;
};

/** A product's words, one per line (what the script writer and image prompts will use). */
const productWords = (product: ProductWords) =>
  [
    product.name,
    product.brand,
    product.description,
    ...(product.benefits ?? []),
    product.targetCustomer,
    ...(product.painPoints ?? []),
  ]
    .map((line) => line?.trim())
    .filter(Boolean)
    .join("\n");

/**
 * Rules 5–6: a product's details go into scripts and image prompts, so they are checked first.
 * Returns a polite problem, or null when they're fine. Blocks are logged for review.
 */
async function productProblem(
  product: ProductWords,
  context: { workspaceId: string; userId: string; productId?: string },
) {
  try {
    const check = await checkText(
      productWords(product),
      {
        surface: "product",
        workspaceId: context.workspaceId,
        userId: context.userId,
        target: { table: "products", id: context.productId ?? null },
      },
      "These product details",
    );
    return check.allowed ? null : check.message;
  } catch (error) {
    console.error("Product check failed:", error);
    return moderationUnavailable;
  }
}

/** Files we no longer use. A failure only leaves a stray file behind, so it is just logged. */
async function deleteFiles(keys: (string | null)[]) {
  for (const key of keys) {
    if (key) await deleteObject(key).catch((cause) => console.error("Photo not deleted:", cause));
  }
}

/** Why a page couldn't be read, in words for the user. */
function importProblem(error: unknown) {
  if (!(error instanceof SafeFetchError)) return "We couldn't read that page.";
  switch (error.code) {
    case "BAD_URL":
      return "Please paste a valid product link, e.g. yourstore.in/product.";
    case "BLOCKED":
      return "That link doesn't point to a public website.";
    case "TIMEOUT":
      return "The shop took too long to answer.";
    case "TOO_BIG":
      return "That page is too big for us to read.";
    case "TOO_MANY_REDIRECTS":
      return "That link sends us to too many other pages.";
    case "HTTP_ERROR":
      return error.status === 404 || error.status === 410
        ? "That page doesn't exist (error 404). Check the link."
        : "The shop didn't let us read the page. Some shops, like Amazon and Flipkart, often block automatic readers.";
    default:
      return "We couldn't reach that website.";
  }
}

/** Checks photos uploaded from the browser: this workspace's, really stored, right type and size. */
async function checkUploadedPhotos(workspaceId: string, keys: string[]) {
  for (const key of keys) {
    if (!isUploadKeyOf(key, workspaceId, "productPhoto")) {
      return "A photo doesn't belong to your workspace. Please upload it again.";
    }
    const stored = await getObjectInfo(key).catch((cause: unknown) => {
      console.error("Photo check failed:", cause);
      return "unavailable" as const;
    });
    if (stored === "unavailable")
      return "File storage isn't available right now. Please try again later.";
    if (!stored) return "A photo didn't finish uploading. Please upload it again.";
    const problem = checkUploadFile("productPhoto", {
      type: stored.contentType ?? "",
      size: stored.size,
    });
    if (problem) {
      await deleteFiles([key]);
      return problem;
    }
  }
  return null;
}

/**
 * "Paste link": reads the product page (safely), writes benefits / target customer / pain points
 * with the text model, copies the photos to R2 and saves the product. When the page can't be
 * read, returns { error, prefill } so the form can switch to "Upload manually".
 */
export async function importProduct(rawUrl: string): Promise<ImportResult> {
  const url = normalizeProductUrl(String(rawUrl ?? "").slice(0, 2000));
  if (!url) return { error: "Please paste a valid product link, e.g. yourstore.in/product." };
  const { user, workspace } = await getAppContext();
  const supabase = await createSupabaseServerClient();
  const manual = (fields: Partial<ManualPrefill> = {}): ManualPrefill => ({
    name: "",
    brand: "",
    description: "",
    price: "",
    currency: workspace.currency,
    ...fields,
    sourceUrl: url,
  });

  // Per user and per IP (counts every try, also failed ones)...
  const busy = await slowDownFor("import");
  if (busy) return { error: `${busy} You can also add it by hand below.`, prefill: manual() };

  // ...and each saved import (it read a page and called the text model) per workspace.
  const { count } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspace.id)
    .not("source_url", "is", null)
    .gte("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString());
  if ((count ?? 0) >= productLimits.importsPerHour) {
    return {
      error: `You've imported ${productLimits.importsPerHour} products in the last hour. Please wait a bit, or add this one by hand.`,
      prefill: manual(),
    };
  }

  let page;
  try {
    page = await readProductPage(url);
  } catch (error) {
    return { error: `${importProblem(error)} Add the details below instead.`, prefill: manual() };
  }
  // Only a <title> (e.g. a "prove you're human" page) isn't enough to trust.
  const found = page.sources.some((source) => source !== "html");
  if (!page.title || !found) {
    return {
      error: "We couldn't find the product details on that page. Add them below instead.",
      prefill: manual({
        name: page.title ?? "",
        description: page.description ?? "",
      }),
    };
  }
  const title = page.title;

  // Summary and photos at the same time. Neither is required: the user can add them later.
  const [summary, photos] = await Promise.all([
    summariseProduct({ ...page, title }).catch((error: unknown) => {
      console.error("Product summary failed:", (error as Error).message);
      return null;
    }),
    copyImagesToR2(workspace.id, page.images).catch((error: unknown) => {
      console.error("Product photos not copied:", (error as Error).message);
      return [];
    }),
  ]);

  const problem = await productProblem(
    {
      name: title,
      brand: page.brand,
      description: page.description,
      benefits: summary?.benefits,
      targetCustomer: summary?.targetCustomer,
      painPoints: summary?.painPoints,
    },
    { workspaceId: workspace.id, userId: user.id },
  );
  if (problem) {
    await deleteFiles(photos.map((photo) => photo.key));
    return {
      error: `${problem} You can fix the details below.`,
      prefill: manual({
        name: title,
        brand: page.brand ?? "",
        description: page.description ?? "",
      }),
    };
  }

  const { data: product, error } = await supabase
    .from("products")
    .insert({
      workspace_id: workspace.id,
      name: title,
      brand: page.brand,
      description: page.description,
      price: page.price,
      currency: page.price !== null ? (page.currency ?? workspace.currency) : page.currency,
      source_url: url,
      benefits: summary?.benefits ?? [],
      target_customer: summary?.targetCustomer || null,
      pain_points: summary?.painPoints ?? [],
      details: { import: { sources: page.sources, summary: summary ? "ai" : "none" } },
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error || !product) {
    console.error("Product not saved:", error?.message);
    await deleteFiles(photos.map((photo) => photo.key));
    return { error: "Couldn't save the product. Please try again.", prefill: manual() };
  }

  if (photos.length > 0) {
    const { error: photoError } = await supabase.from("product_images").insert(
      photos.map((photo, index) => ({
        workspace_id: workspace.id,
        product_id: product.id,
        storage_key: photo.key,
        source: "scraped",
        source_url: photo.sourceUrl.slice(0, 2000),
        sort_order: index,
      })),
    );
    if (photoError) {
      console.error("Product photos not saved:", photoError.message);
      await deleteFiles(photos.map((photo) => photo.key));
    }
  }
  await track({
    event: "product_imported",
    userId: user.id,
    // which readers found the details (json-ld, open-graph, shopify…), never the link itself
    properties: { method: "link", source: page.sources.join("+"), photos: photos.length },
  });
  return { productId: product.id };
}

/** "Upload manually": saves a product from the form, with photos uploaded in the dialog. */
export async function createProduct(
  input: ProductDetailsInput,
  photoKeys: string[],
): Promise<CreateResult> {
  const parsed = productDetailsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const keys = [...new Set(Array.isArray(photoKeys) ? photoKeys.map(String) : [])];
  if (keys.length > productLimits.photos) {
    return { error: `A product can have up to ${productLimits.photos} photos.` };
  }
  const { user, workspace } = await getAppContext();
  const problem = await checkUploadedPhotos(workspace.id, keys);
  if (problem) return { error: problem };

  const values = parsed.data;
  // the words go through the text model's content check
  const busy = await slowDownFor("script");
  if (busy) return { error: busy };
  const blocked = await productProblem(values, { workspaceId: workspace.id, userId: user.id });
  if (blocked) return { error: blocked };
  const supabase = await createSupabaseServerClient();
  const { data: product, error } = await supabase
    .from("products")
    .insert({
      workspace_id: workspace.id,
      name: values.name,
      brand: values.brand,
      description: values.description,
      price: values.price,
      currency: values.currency,
      source_url: values.sourceUrl,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error || !product) {
    console.error("Product not created:", error?.message);
    return { error: "Couldn't save the product. Please try again." };
  }
  if (keys.length > 0) {
    const { error: photoError } = await supabase.from("product_images").insert(
      keys.map((key, index) => ({
        workspace_id: workspace.id,
        product_id: product.id,
        storage_key: key,
        source: "upload",
        sort_order: index,
      })),
    );
    if (photoError) {
      console.error("Product photos not saved:", photoError.message);
      await deleteFiles(keys);
    }
  }
  await track({
    event: "product_imported",
    userId: user.id,
    properties: { method: "manual", source: null, photos: keys.length },
  });
  return { productId: product.id };
}

/** Saves the product editor: details, notes, and which photos to keep in which order. */
export async function saveProduct(productId: string, input: ProductInput): Promise<ActionResult> {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const found = await findProduct(productId);
  if (!found) return { error: NOT_FOUND };

  const values = parsed.data;
  // checked again only when the words changed (photo order alone needs no check)
  const { data: before } = await found.supabase
    .from("products")
    .select("name, brand, description, benefits, target_customer, pain_points")
    .eq("id", found.product.id)
    .maybeSingle();
  const old = before && {
    ...before,
    targetCustomer: before.target_customer,
    painPoints: before.pain_points,
  };
  if (!old || productWords(old) !== productWords(values)) {
    const busy = await slowDownFor("script");
    if (busy) return { error: busy };
    const blocked = await productProblem(values, {
      workspaceId: found.context.workspace.id,
      userId: found.context.user.id,
      productId: found.product.id,
    });
    if (blocked) return { error: blocked };
  }
  const { error } = await found.supabase
    .from("products")
    .update({
      name: values.name,
      brand: values.brand,
      description: values.description,
      price: values.price,
      currency: values.currency,
      source_url: values.sourceUrl,
      benefits: values.benefits,
      target_customer: values.targetCustomer,
      pain_points: values.painPoints,
    })
    .eq("id", found.product.id);
  if (error) {
    console.error("Product not saved:", error.message);
    return { error: "Couldn't save the product. Please try again." };
  }

  const { data: removed, error: photoError } = await found.supabase.rpc("save_product_images", {
    p_product_id: found.product.id,
    p_image_ids: values.imageIds,
  });
  if (photoError) {
    console.error("Product photos not saved:", photoError.message);
    return {
      error: "The details were saved, but the photos weren't. Please reload and try again.",
    };
  }
  await deleteFiles(removed ?? []);
  refresh();
}

/**
 * Adds a photo uploaded on the product page (bind productId first). The key comes from the
 * browser, so it is checked like any upload. Saved at once, last in the order.
 */
export async function addProductPhoto(
  productId: string,
  file: UploadedFile,
): Promise<{ photo: AddedPhoto } | { error: string }> {
  const found = await findProduct(productId);
  if (!found) return { error: NOT_FOUND };
  const { product, context, supabase } = found;
  if (file.kind !== "productPhoto") return { error: "This isn't a product photo." };
  // First: is it really this workspace's upload? (Only then may we delete it.)
  const problem = await checkUploadedPhotos(context.workspace.id, [file.key]);
  if (problem) return { error: problem };

  const { data: existing } = await supabase
    .from("product_images")
    .select("sort_order")
    .eq("product_id", product.id)
    .order("sort_order", { ascending: false });
  if ((existing?.length ?? 0) >= productLimits.photos) {
    await deleteFiles([file.key]);
    return { error: `A product can have up to ${productLimits.photos} photos.` };
  }

  const { data: photo, error } = await supabase
    .from("product_images")
    .insert({
      workspace_id: context.workspace.id,
      product_id: product.id,
      storage_key: file.key,
      source: "upload",
      sort_order: (existing?.[0]?.sort_order ?? -1) + 1,
    })
    .select("id, storage_key")
    .single();
  if (error || !photo) return { error: "Couldn't save the photo. Please try again." };
  return { photo: { id: photo.id, url: publicUrlOrNull(photo.storage_key) } };
}

/**
 * "Use as B-roll" in the image studio: copies a gallery image into its product's photos (ads
 * make their B-roll from product photos). Free. The copy is a separate file.
 */
export async function addPhotoFromGallery(
  imageId: string,
): Promise<{ productId: string } | { error: string }> {
  if (!z.uuid().safeParse(imageId).success) return { error: "This image doesn't exist any more." };
  const context = await getAppContext();
  try {
    const { item, productId } = await brollSource(context.workspace.id, imageId);
    const found = await findProduct(productId);
    if (!found) return { error: NOT_FOUND };
    const { count } = await found.supabase
      .from("product_images")
      .select("id", { count: "exact", head: true })
      .eq("product_id", productId);
    if ((count ?? 0) >= productLimits.photos) {
      return { error: `A product can have up to ${productLimits.photos} photos.` };
    }
    const key = await copyToProductPhotos(context.workspace.id, item);
    const { data: last } = await found.supabase
      .from("product_images")
      .select("sort_order")
      .eq("product_id", productId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await found.supabase.from("product_images").insert({
      workspace_id: context.workspace.id,
      product_id: productId,
      storage_key: key,
      source: "generated",
      sort_order: (last?.sort_order ?? -1) + 1,
    });
    if (error) {
      await deleteFiles([key]);
      return { error: "Couldn't save the photo. Please try again." };
    }
    return { productId };
  } catch (cause) {
    if (cause instanceof ImageError) return { error: cause.message };
    console.error("Gallery image not added to the product:", cause);
    return { error: "Couldn't add the photo. Please try again." };
  }
}

/** Deletes a product and its photo files. Ads made from it keep their files. */
export async function deleteProduct(productId: string): Promise<{ ok: true } | { error: string }> {
  const found = await findProduct(productId);
  if (!found) return { error: NOT_FOUND };
  const { data: photos } = await found.supabase
    .from("product_images")
    .select("storage_key")
    .eq("product_id", found.product.id);

  const { error } = await found.supabase.from("products").delete().eq("id", found.product.id);
  if (error) return { error: "Couldn't delete the product. Please try again." };
  await deleteFiles((photos ?? []).map((photo) => photo.storage_key));
  return { ok: true };
}
