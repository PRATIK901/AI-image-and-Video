import "server-only";

import { productLimits } from "@config/products";
import {
  extractFromShopifyJson,
  extractPartsFromHtml,
  mergeProducts,
  shopifyJsonUrl,
  type ExtractedProduct,
  type ProductPart,
} from "@/lib/product-extract";
import { uploadBuffer } from "@/lib/r2";
import { newUploadKey, sniffImageType, uploadKinds } from "@/lib/uploads";
import { checkFetchUrl, safeFetch, SafeFetchError } from "@/server/safe-fetch";

// Product import, step by step (used by importProduct in app/products/actions.ts):
//   1. readProductPage(url)        page + Shopify JSON (at the same time), details extracted
//   2. copyImagesToR2(…)           photos downloaded safely and saved in our bucket
// The text model's summary is added by the action (summariseProduct in src/server/llm.ts).

/** Smaller files are icons or tracking pixels, not product photos. */
const MIN_PHOTO_BYTES = 2 * 1024;
const PHOTO_TIMEOUT_MS = 10_000;

/** Reads a product page. Throws SafeFetchError when neither the page nor Shopify answered. */
export async function readProductPage(url: string): Promise<ExtractedProduct> {
  checkFetchUrl(url); // bad or internal address: stop before any request
  const jsonUrl = shopifyJsonUrl(url);
  const [page, shopify] = await Promise.allSettled([
    safeFetch(url),
    jsonUrl ? safeFetch(jsonUrl, { accept: "application/json" }) : Promise.reject(null),
  ]);

  const parts: ProductPart[] = [];
  if (page.status === "fulfilled") {
    parts.push(...extractPartsFromHtml(page.value.text(), page.value.url));
  }
  if (shopify.status === "fulfilled") {
    try {
      const part = extractFromShopifyJson(JSON.parse(shopify.value.text()), url);
      if (part) parts.push(part);
    } catch {
      // not Shopify after all (HTML or broken JSON)
    }
  }
  if (page.status === "rejected" && parts.length === 0) {
    throw page.reason instanceof SafeFetchError
      ? page.reason
      : new SafeFetchError("Couldn't read the page.", "NETWORK");
  }
  return mergeProducts(parts);
}

export type CopiedPhoto = { key: string; sourceUrl: string };

/**
 * Downloads up to `importedPhotos` photos (safely, like the page) and saves them in R2 as
 * product photos of the workspace. Photos that fail, are too big or aren't JPG / PNG / WebP are
 * skipped. Keeps the order of `imageUrls`.
 */
export async function copyImagesToR2(
  workspaceId: string,
  imageUrls: string[],
): Promise<CopiedPhoto[]> {
  const results = await Promise.all(
    imageUrls.slice(0, productLimits.importedPhotos).map(async (sourceUrl) => {
      try {
        const response = await safeFetch(sourceUrl, {
          accept: "image/webp,image/jpeg,image/png;q=0.9,image/*;q=0.5",
          maxBytes: uploadKinds.productPhoto.maxBytes,
          timeoutMs: PHOTO_TIMEOUT_MS,
        });
        const contentType = sniffImageType(response.body);
        if (!contentType || response.body.length < MIN_PHOTO_BYTES) return null;
        const key = newUploadKey(workspaceId, "productPhoto", contentType);
        await uploadBuffer(key, response.body, { contentType, aiGenerated: false });
        return { key, sourceUrl };
      } catch (error) {
        console.error("Product photo not copied:", sourceUrl, (error as Error).message);
        return null;
      }
    }),
  );
  return results.filter((photo): photo is CopiedPhoto => photo !== null);
}
