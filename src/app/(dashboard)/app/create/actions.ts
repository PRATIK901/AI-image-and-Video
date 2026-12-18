"use server";

import { ProviderError } from "@/lib/providers/types";
import {
  hookRequestSchema,
  scriptRequestSchema,
  type HookRequestInput,
  type ScriptRequestInput,
} from "@/lib/validation/script";
import { getAppContext, getProduct, listBrandKits } from "@/server/dashboard";
import {
  generateScripts,
  regenerateHook,
  type GeneratedScript,
  type ScriptCheck,
  type ScriptRequest,
} from "@/server/scripts";

// Script actions of the create-ad wizard (step 2). The product and brand kit are loaded here
// (from the current workspace), never taken from the browser, so a script can only be written
// for your own product. Draft, price and Generate actions: draft-actions.ts.

export type WriteScriptsResult = { script: GeneratedScript } | { error: string };
export type NewHookResult = { text: string; moderation: ScriptCheck } | { error: string };

const NO_PRODUCT = "This product doesn't exist any more. Please pick another one.";

/** The script writer's request, built from the checked settings and the workspace's data. */
async function buildRequest(
  settings: ReturnType<typeof scriptRequestSchema.parse>,
): Promise<ScriptRequest | null> {
  const { workspace } = await getAppContext();
  const [product, kits] = await Promise.all([
    getProduct(workspace.id, settings.productId),
    listBrandKits(workspace.id),
  ]);
  if (!product) return null;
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

/** Words for the user when the text model fails. */
function writerProblem(error: unknown) {
  console.error("Script writer failed:", error);
  if (error instanceof Error && /OPENROUTER_API_KEY/.test(error.message)) {
    return "The script writer isn't set up yet (the text model's API key is missing).";
  }
  if (error instanceof ProviderError && error.retryable) {
    return "The script writer is busy right now. Please try again in a minute.";
  }
  return "Couldn't write the script right now. Please try again.";
}

/** "Write scripts": 5 hooks + body + CTA for one of your products. */
export async function writeScripts(input: ScriptRequestInput): Promise<WriteScriptsResult> {
  const parsed = scriptRequestSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const request = await buildRequest(parsed.data);
  if (!request) return { error: NO_PRODUCT };
  try {
    return { script: await generateScripts(request) };
  } catch (error) {
    return { error: writerProblem(error) };
  }
}

/** "New hook" on one hook card: a fresh hook in that card's style. */
export async function writeNewHook(input: HookRequestInput): Promise<NewHookResult> {
  const parsed = hookRequestSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const request = await buildRequest(parsed.data);
  if (!request) return { error: NO_PRODUCT };
  const { style, hooks, body, cta } = parsed.data;
  try {
    const hook = await regenerateHook(request, { style, hooks, body, cta });
    return { text: hook.text, moderation: hook.moderation };
  } catch (error) {
    return { error: writerProblem(error) };
  }
}
