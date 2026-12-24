"use server";

import { z } from "zod";
import { adHref } from "@config/app";
import { languageById } from "@config/scripts";
import {
  adOrder,
  draftProblems,
  firstUnfinishedStep,
  readAdDraft,
  selectedHooks,
  type AdDraft,
} from "@/lib/ad-draft";
import { endCardKitTexts } from "@/lib/brand-kit";
import { adConfigSchema, type CreditEstimate } from "@/lib/credit-estimate";
import { track } from "@/server/analytics";
import { estimateCredits, getBalance, hasTrialOnly } from "@/server/credits";
import { getAppContext, listBrandKits } from "@/server/dashboard";
import { slowDownFor } from "@/server/rate-limit";
import {
  deleteDraftRow,
  getAdPresenter,
  getAdVoice,
  countProductPhotos,
  getProductName,
  insertDraft,
  updateDraft,
} from "@/server/drafts";
import type { ModerationReason } from "@/server/llm";
import { checkText } from "@/server/moderation";
import { OrchestratorError, startAdGeneration } from "@/server/orchestrator";

// Create-ad wizard actions: save / delete a draft, price it, and "Generate". Everything the
// browser sends is checked again here (readAdDraft repairs or drops bad values), and every id
// is looked up inside the user's workspace (or in the enabled libraries).

export type SaveDraftResult = { projectId: string } | { error: string };

const MAX_NAME = 120;
const isId = (value: unknown): value is string => z.uuid().safeParse(value).success;

/** Draft name shown in "Continue a draft": the product's name, else "Untitled ad". */
async function draftName(workspaceId: string, draft: AdDraft) {
  const product = draft.productId && (await getProductName(workspaceId, draft.productId));
  return product ? `${product} ad`.slice(0, MAX_NAME) : "Untitled ad";
}

/** Saves the wizard's choices (new draft when `projectId` is null). */
export async function saveDraft(
  projectId: string | null,
  input: unknown,
): Promise<SaveDraftResult> {
  const { user, workspace } = await getAppContext();
  const draft = readAdDraft(input);
  try {
    const fields = { name: await draftName(workspace.id, draft), settings: draft };
    if (!projectId) {
      const id = await insertDraft(workspace.id, user.id, fields);
      if (draft.template) {
        await track({
          event: "template_used",
          userId: user.id,
          properties: { template: draft.template },
        });
      }
      return { projectId: id };
    }
    if (!isId(projectId)) return { error: "This draft doesn't exist." };
    if (await updateDraft(workspace.id, projectId, fields)) return { projectId };
    return { error: "This draft was already sent for generation, or deleted." };
  } catch (error) {
    console.error(error);
    return { error: "Couldn't save your draft. Check your connection." };
  }
}

export async function deleteDraft(projectId: string): Promise<{ ok: true } | { error: string }> {
  if (!isId(projectId)) return { error: "This draft doesn't exist." };
  const { workspace } = await getAppContext();
  try {
    await deleteDraftRow(workspace.id, projectId);
    return { ok: true };
  } catch (error) {
    console.error(error);
    return { error: "Couldn't delete the draft. Please try again." };
  }
}

export type DraftPrice = {
  estimate: CreditEstimate;
  balance: number;
  /** Only free-trial credits: Standard tier only, and the ad is watermarked. */
  trialOnly: boolean;
};

/**
 * Live price on the Review step (the order from adOrder(draft)): credits, balance and the
 * trial rule (trial credits are priced as Standard, the only tier they can make).
 */
export async function priceDraft(input: unknown): Promise<DraftPrice | { error: string }> {
  const parsed = adConfigSchema.safeParse(input);
  if (!parsed.success) return { error: "This order isn't complete yet." };
  const { workspace } = await getAppContext();
  try {
    const [balance, trialOnly] = await Promise.all([
      getBalance(workspace.id),
      hasTrialOnly(workspace.id),
    ]);
    const order = trialOnly ? { ...parsed.data, tier: "standard" as const } : parsed.data;
    return { estimate: await estimateCredits(order), balance, trialOnly };
  } catch (error) {
    console.error(error);
    return { error: "Couldn't work out the price right now. Please try again." };
  }
}

export type GenerateProblem = {
  error: string;
  /** Wizard step to send the user back to (1–7). */
  step?: number;
  /** Content-check problems in the script. */
  flags?: ModerationReason[];
  /** Not enough credits: offer the billing page. */
  needsCredits?: boolean;
};

/**
 * "Generate": checks the draft, the libraries, the script's content, the trial rule and the
 * balance, then hands the ad to the orchestrator. `href` = its live status page.
 */
export async function generateAd(
  projectId: string,
  input: unknown,
): Promise<{ href: string } | GenerateProblem> {
  if (!isId(projectId)) return { error: "Your draft isn't saved yet. Please try again." };
  const busy = await slowDownFor("generate");
  if (busy) return { error: busy };
  const { user, workspace } = await getAppContext();
  const trialOnly = await hasTrialOnly(workspace.id);
  // Trial credits only make Standard ads (the database refuses others too).
  const draft: AdDraft = { ...readAdDraft(input), step: 7, ...(trialOnly && { tier: "standard" }) };

  const problems = draftProblems(draft);
  const step = firstUnfinishedStep(draft);
  if (step) return { error: Object.values(problems)[0]!, step };
  const script = draft.script!;
  const adLanguage = languageById(draft.language).adLanguage;

  const [product, photos, presenter, voice, kits] = await Promise.all([
    getProductName(workspace.id, draft.productId!),
    countProductPhotos(workspace.id, draft.productId!),
    getAdPresenter(draft.presenterId!),
    getAdVoice(draft.voiceId!),
    listBrandKits(workspace.id),
  ]);
  if (!product) return { error: "This product doesn't exist any more. Pick another one.", step: 1 };
  if (!presenter) return { error: "This presenter isn't available any more.", step: 3 };
  if (!presenter.languages.includes(adLanguage)) {
    return {
      error: `${presenter.name} doesn't present in this language. Pick another presenter.`,
      step: 3,
    };
  }
  if (!voice || voice.language !== adLanguage) {
    return { error: "Pick a voice that speaks the ad's language.", step: 4 };
  }
  if (draft.broll && photos === 0) {
    return {
      error:
        "B-roll brings your product photos to life: add a photo to the product, or turn B-roll off.",
      step: 5,
    };
  }
  if (draft.brandKitId && !kits.some((kit) => kit.id === draft.brandKitId)) {
    return { error: "This brand kit doesn't exist any more. Pick another one.", step: 5 };
  }

  // Rule 6: the user may have edited the script, so check the final words again.
  const kit = kits.find((item) => item.id === draft.brandKitId);
  const words = [
    ...selectedHooks(script).map((hook) => hook.text),
    script.body,
    script.cta,
    // everything the end card writes: its button text (from a template or typed in step 5) and
    // the kit's name, button text, website and Instagram handle (saved without a check)
    ...(draft.endCard ? [draft.endCardText, ...endCardKitTexts(kit)] : []),
  ].filter((text): text is string => Boolean(text?.trim()));
  try {
    const check = await checkText(
      words.join("\n\n"),
      {
        surface: "ad_script",
        workspaceId: workspace.id,
        userId: user.id,
        target: { table: "ad_projects", id: projectId },
      },
      "Some lines of this ad",
    );
    if (!check.allowed) {
      return { error: check.message, step: 2, flags: check.reasons };
    }
  } catch (error) {
    console.error("Script check failed:", error);
    return { error: "Couldn't check the script right now. Please try again in a minute." };
  }

  try {
    const [estimate, balance] = await Promise.all([
      estimateCredits(adOrder(draft)),
      getBalance(workspace.id),
    ]);
    if (balance < estimate.total) {
      return {
        error: `This ad needs ${estimate.total} credits and you have ${balance}.`,
        needsCredits: true,
      };
    }
    await startAdGeneration({
      workspaceId: workspace.id,
      userId: user.id,
      projectId,
      draft,
      watermarked: trialOnly,
    });
    await track({
      event: "ad_generate_clicked",
      userId: user.id,
      properties: {
        tier: draft.tier,
        variations: selectedHooks(script).length,
        credits: estimate.total,
        formats: draft.formats.length,
        language: draft.language,
        template: draft.template,
        trial: trialOnly,
      },
    });
  } catch (error) {
    // A second click (or another tab) already started it: just show its status.
    if (!(error instanceof OrchestratorError && error.code === "ALREADY_STARTED")) {
      console.error("Generate failed:", error);
      return { error: "Couldn't start your ad. Please try again." };
    }
  }
  return { href: adHref(projectId) };
}
