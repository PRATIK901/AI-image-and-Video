import "server-only";

import { moderationUnavailable } from "@/lib/moderation";
import { ProviderError } from "@/lib/providers/types";
import { getProduct, listBrandKits } from "@/server/dashboard";
import { checkText } from "@/server/moderation";
import type { ScriptRequest } from "@/server/scripts";

// The script writer's request for one of the workspace's products: product details and brand
// kit are loaded here (as the signed-in user, so only their own workspace's), never taken from
// the browser. Used by the create-ad wizard and by "Make more variations" on an ad.

export type ScriptRequestSettings = Pick<
  ScriptRequest,
  "language" | "tone" | "duration" | "hookStyles" | "offer" | "festival"
> & { productId: string; brandKitId?: string | null };

/** null when the product doesn't exist (any more) in this workspace. */
export async function buildScriptRequest(
  workspaceId: string,
  settings: ScriptRequestSettings,
): Promise<ScriptRequest | null> {
  const [product, kits] = await Promise.all([
    getProduct(workspaceId, settings.productId),
    listBrandKits(workspaceId),
  ]);
  if (!product) return null;
  // the chosen kit, else the default one, else any
  const kit =
    kits.find((item) => item.id === settings.brandKitId) ??
    kits.find((item) => item.is_default) ??
    kits[0] ??
    null;
  return {
    product: {
      name: product.name,
      brand: product.brand,
      description: product.description,
      price: product.price,
      currency: product.currency,
      benefits: product.benefits,
      targetCustomer: product.target_customer,
      painPoints: product.pain_points,
    },
    brandKit: kit && {
      name: kit.name,
      ctaText: kit.cta_text,
      website: kit.website_url,
      instagram: kit.instagram_handle,
    },
    language: settings.language,
    tone: settings.tone,
    duration: settings.duration,
    hookStyles: settings.hookStyles,
    offer: settings.offer,
    festival: settings.festival,
  };
}

/**
 * The user's own words in the script settings (offer, festival) are checked before the writer
 * uses them (rule 6). Returns a polite problem, or null. Product details were checked when the
 * product was saved.
 */
export async function scriptSettingsProblem(
  settings: Pick<ScriptRequest, "offer" | "festival">,
  context: { workspaceId: string; userId: string; productId: string },
) {
  const words = [settings.offer, settings.festival].map((text) => text?.trim()).filter(Boolean);
  if (words.length === 0) return null;
  try {
    const check = await checkText(
      words.join("\n"),
      {
        surface: "script_settings",
        workspaceId: context.workspaceId,
        userId: context.userId,
        target: { table: "products", id: context.productId },
      },
      "The offer or festival you typed",
    );
    return check.allowed ? null : check.message;
  } catch (error) {
    console.error("Script settings check failed:", error);
    return moderationUnavailable;
  }
}

/** Words for the user when the text model fails. */
export function writerProblem(error: unknown) {
  console.error("Script writer failed:", error);
  if (error instanceof Error && /OPENROUTER_API_KEY/.test(error.message)) {
    return "The script writer isn't set up yet (the text model's API key is missing).";
  }
  if (error instanceof ProviderError && error.retryable) {
    return "The script writer is busy right now. Please try again in a minute.";
  }
  return "Couldn't write the script right now. Please try again.";
}
