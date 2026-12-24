"use server";

import { z } from "zod";
import { captionEdits, moreVariations } from "@config/ad-style";
import { hookStyleIds } from "@config/hooks";
import { createAdHref } from "@config/app";
import { scriptLanguageIds, scriptLimits } from "@config/scripts";
import {
  AD_NAME_MAX,
  AdActionError,
  deleteAd,
  duplicateAd,
  renameAd,
  shareAd,
  stopSharingAd,
} from "@/server/ads";
import { track } from "@/server/analytics";
import { CaptionEditError, editAdCaptions } from "@/server/captions";
import { CreditError } from "@/server/credits";
import { getAppContext } from "@/server/dashboard";
import { slowDownFor } from "@/server/rate-limit";
import { OrchestratorError, retryVariant } from "@/server/orchestrator";
import { writerProblem } from "@/server/script-request";
import type { ScriptCheck } from "@/server/scripts";
import {
  orderTranslation,
  TranslationError,
  translateAdScript,
  type TranslationDraft,
} from "@/server/translations";
import { orderHookVariations, VariationError, writeVariationHook } from "@/server/variations";

// Server actions of the ad status page (/app/ads/<id>):
//   retryAd       the Retry button of an ad that lost a part. Makes only the failed parts again
//                 (their credits are held again; the rest was kept).
//   editCaptions  saves edited caption lines and re-makes only the video (free, limited).
//   writeHook     "Write a new hook" in the Make more variations dialog (the script writer).
//   makeVariations  new hook variations of a finished ad (the extra-hook price each).
//   translateScript / makeTranslation   "Translate this ad": the text model's translation (to
//                 edit), then the translated version (the lip-sync price, src/server/translations.ts).
//   shareLink / stopSharing   the public view-only link (/v/<id>).
//   rename / duplicate / remove   the ad as a whole (src/server/ads.ts).

export type RetryResult = { ok: true } | { error: string; needsCredits?: boolean };

export async function retryAd(variantId: string): Promise<RetryResult> {
  if (!z.uuid().safeParse(variantId).success) return { error: "This ad doesn't exist." };
  const busy = await slowDownFor("generate");
  if (busy) return { error: busy };
  const { workspace } = await getAppContext();
  try {
    await retryVariant(workspace.id, variantId);
    return { ok: true };
  } catch (error) {
    if (error instanceof CreditError && error.code === "INSUFFICIENT_CREDITS") {
      return {
        error: "You don't have enough credits to make this part again.",
        needsCredits: true,
      };
    }
    if (error instanceof OrchestratorError) {
      // a second click (or another tab) already retried it: nothing to do
      if (error.code === "NOTHING_TO_RETRY") return { ok: true };
      if (error.code === "NOT_FOUND") return { error: "This ad doesn't exist." };
    }
    console.error("Retry failed:", error);
    return { error: "Couldn't retry right now. Please try again in a minute." };
  }
}

export type EditCaptionsResult = { ok: true } | { error: string };

const editSchema = z.object({
  variantId: z.uuid(),
  // generous here (letters are counted after trimming in editAdCaptions)
  lines: z.array(z.string().max(captionEdits.maxLineChars * 2)).max(300),
});

export async function editCaptions(
  variantId: string,
  lines: string[],
): Promise<EditCaptionsResult> {
  const parsed = editSchema.safeParse({ variantId, lines });
  if (!parsed.success) return { error: "These captions can't be saved." };
  // the new words go through the text model's content check
  const busy = await slowDownFor("script");
  if (busy) return { error: busy };
  const { user, workspace } = await getAppContext();
  try {
    await editAdCaptions(workspace.id, parsed.data.variantId, parsed.data.lines, user.id);
    return { ok: true };
  } catch (error) {
    if (error instanceof CaptionEditError) return { error: error.message };
    console.error("Caption edit failed:", error);
    return { error: "Couldn't save the captions right now. Please try again in a minute." };
  }
}

export type WriteHookResult = { text: string; moderation: ScriptCheck } | { error: string };

const writeHookSchema = z.object({
  projectId: z.uuid(),
  style: z.enum(hookStyleIds),
  // hooks already in the dialog (the new one must be different)
  current: z.array(z.string().max(scriptLimits.hookChars)).max(20),
});

export async function writeHook(
  projectId: string,
  style: string,
  current: string[],
): Promise<WriteHookResult> {
  const parsed = writeHookSchema.safeParse({ projectId, style, current });
  if (!parsed.success) return { error: "Couldn't write a hook for this ad." };
  const busy = await slowDownFor("script");
  if (busy) return { error: busy };
  const { workspace } = await getAppContext();
  try {
    return await writeVariationHook(
      workspace.id,
      parsed.data.projectId,
      parsed.data.style,
      parsed.data.current,
    );
  } catch (error) {
    if (error instanceof VariationError) return { error: error.message };
    return { error: writerProblem(error) };
  }
}

export type MakeVariationsResult =
  { ok: true; added: number } | { error: string; needsCredits?: boolean };

const makeSchema = z.object({
  projectId: z.uuid(),
  // generous here: orderHookVariations() checks the exact limits
  hooks: z
    .array(z.string().max(scriptLimits.hookChars * 2))
    .min(1)
    .max(moreVariations.maxPerOrder),
});

export async function makeVariations(
  projectId: string,
  hooks: string[],
): Promise<MakeVariationsResult> {
  const parsed = makeSchema.safeParse({ projectId, hooks });
  if (!parsed.success) {
    return { error: `Pick 1 to ${moreVariations.maxPerOrder} hooks.` };
  }
  const busy = await slowDownFor("generate");
  if (busy) return { error: busy };
  const { user, workspace } = await getAppContext();
  try {
    const { variantIds } = await orderHookVariations(
      { workspaceId: workspace.id, userId: user.id },
      parsed.data.projectId,
      parsed.data.hooks,
    );
    return { ok: true, added: variantIds.length };
  } catch (error) {
    if (error instanceof VariationError) {
      return { error: error.message, needsCredits: error.code === "NO_CREDITS" || undefined };
    }
    console.error("More variations failed:", error);
    return { error: "Couldn't start the new variations. Please try again in a minute." };
  }
}

export type TranslateScriptResult = TranslationDraft | { error: string };

const translateSchema = z.object({
  projectId: z.uuid(),
  variantId: z.uuid(),
  language: z.enum(scriptLanguageIds),
});

export async function translateScript(
  projectId: string,
  variantId: string,
  language: string,
): Promise<TranslateScriptResult> {
  const parsed = translateSchema.safeParse({ projectId, variantId, language });
  if (!parsed.success) return { error: "Pick a language to translate into." };
  const busy = await slowDownFor("script");
  if (busy) return { error: busy };
  const { workspace } = await getAppContext();
  try {
    return await translateAdScript(
      workspace.id,
      parsed.data.projectId,
      parsed.data.variantId,
      parsed.data.language,
    );
  } catch (error) {
    if (error instanceof TranslationError) return { error: error.message };
    return { error: writerProblem(error) };
  }
}

export type MakeTranslationResult = { ok: true } | { error: string; needsCredits?: boolean };

const makeTranslationSchema = translateSchema.extend({
  voiceId: z.uuid(),
  // generous here: orderTranslation() checks the exact limits
  hook: z.string().max(scriptLimits.hookChars * 2),
  body: z.string().max(scriptLimits.bodyChars * 2),
  cta: z.string().max(scriptLimits.ctaChars * 2),
});

export async function makeTranslation(
  order: z.input<typeof makeTranslationSchema>,
): Promise<MakeTranslationResult> {
  const parsed = makeTranslationSchema.safeParse(order);
  if (!parsed.success) return { error: "Check the language, the voice and the text." };
  const busy = await slowDownFor("generate");
  if (busy) return { error: busy };
  const { user, workspace } = await getAppContext();
  try {
    await orderTranslation({ workspaceId: workspace.id, userId: user.id }, parsed.data);
    return { ok: true };
  } catch (error) {
    if (error instanceof TranslationError) {
      return { error: error.message, needsCredits: error.code === "NO_CREDITS" || undefined };
    }
    console.error("Translation failed:", error);
    return { error: "Couldn't start the translation. Please try again in a minute." };
  }
}

const isId = (value: string) => z.uuid().safeParse(value).success;

/** Words for the user when an ad action fails for a reason they can't fix. */
function actionProblem(what: string, error: unknown) {
  if (error instanceof AdActionError) return error.message;
  console.error(`Ad ${what} failed:`, error);
  return `Couldn't ${what} the ad right now. Please try again.`;
}

export type ShareResult = { url: string } | { error: string };

export async function shareLink(projectId: string): Promise<ShareResult> {
  if (!isId(projectId)) return { error: "This ad doesn't exist." };
  const { user, workspace } = await getAppContext();
  try {
    const url = await shareAd(workspace.id, projectId);
    await track({ event: "share", userId: user.id, properties: {} });
    return { url };
  } catch (error) {
    return { error: actionProblem("share", error) };
  }
}

export async function stopSharing(projectId: string): Promise<{ ok: true } | { error: string }> {
  if (!isId(projectId)) return { error: "This ad doesn't exist." };
  const { workspace } = await getAppContext();
  try {
    await stopSharingAd(workspace.id, projectId);
    return { ok: true };
  } catch (error) {
    return { error: actionProblem("unshare", error) };
  }
}

export async function rename(
  projectId: string,
  name: string,
): Promise<{ name: string } | { error: string }> {
  if (!isId(projectId) || name.length > AD_NAME_MAX * 2)
    return { error: "This name can't be used." };
  const { workspace } = await getAppContext();
  try {
    return { name: await renameAd(workspace.id, projectId, name) };
  } catch (error) {
    return { error: actionProblem("rename", error) };
  }
}

/** Copies the ad's choices into a new draft; `href` opens it in the create-ad wizard. */
export async function duplicate(projectId: string): Promise<{ href: string } | { error: string }> {
  if (!isId(projectId)) return { error: "This ad doesn't exist." };
  const { user, workspace } = await getAppContext();
  try {
    const draft = await duplicateAd(workspace.id, user.id, projectId);
    return { href: createAdHref({ draft }) };
  } catch (error) {
    return { error: actionProblem("copy", error) };
  }
}

/** Deletes the ad and its files. The browser has already gone back to the library. */
export async function remove(projectId: string): Promise<{ ok: true } | { error: string }> {
  if (!isId(projectId)) return { error: "This ad doesn't exist." };
  const { workspace } = await getAppContext();
  try {
    await deleteAd(workspace.id, projectId);
    return { ok: true };
  } catch (error) {
    return { error: actionProblem("delete", error) };
  }
}
