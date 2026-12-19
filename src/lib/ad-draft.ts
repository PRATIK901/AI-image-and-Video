import { z } from "zod";
import {
  adFormats,
  captionStyles,
  hookVariations,
  musicMoods,
  wizardSteps,
  type WizardStepId,
} from "@config/ad-style";
import { CTA_MAX_LENGTH, toneIds } from "@config/brand-kit";
import { defaultHookStyles, hookStyleIds } from "@config/hooks";
import { languageById, scriptLanguageIds, scriptLimits } from "@config/scripts";
import { clampSpeed, voiceSpeed } from "@config/voices";
import type { AdConfig } from "@/lib/credit-estimate";
import { Constants } from "@/lib/supabase/types";

// The create-ad wizard's draft: everything the user chose, saved in ad_projects.settings so
// they can leave and come back. Every field has a default (`.catch`), so an old or damaged
// draft still opens. Used by the wizard (browser), its server actions and the orchestrator.

const ids = <T extends readonly { id: string }[]>(items: T) =>
  items.map((item) => item.id) as [T[number]["id"], ...T[number]["id"][]];

const hookSchema = z.object({
  style: z.enum(hookStyleIds),
  text: z.string().max(scriptLimits.hookChars),
});

/** A written script: hooks, which of them become ads (in order), the shared body and CTA. */
const scriptSchema = z.object({
  /** The language it was written in (it must match the draft's language). */
  language: z.enum(scriptLanguageIds),
  hooks: z.array(hookSchema).min(1).max(8),
  /** Indexes of the hooks to use: the first is the main ad, the others hook variations. */
  selected: z
    .array(z.number().int().min(0).max(7))
    .max(hookVariations.max)
    .transform((list) => [...new Set(list)]),
  body: z.string().max(scriptLimits.bodyChars),
  cta: z.string().max(scriptLimits.ctaChars),
});

const scriptSettingsSchema = z.object({
  tone: z.enum(toneIds),
  duration: z.union([z.literal(15), z.literal(20), z.literal(30)]),
  hookStyles: z.array(z.enum(hookStyleIds)).min(1),
  offer: z.string().max(scriptLimits.offerChars),
  festival: z.string().max(60),
});

export type ScriptSettings = z.output<typeof scriptSettingsSchema>;

export const defaultScriptSettings: ScriptSettings = {
  tone: "fun",
  duration: 20,
  hookStyles: defaultHookStyles,
  offer: "",
  festival: "",
};

const optionalId = z.uuid().nullable().catch(null);

export const adDraftSchema = z.object({
  version: z.literal(1).catch(1),
  /** Step the user was on (1–7). */
  step: z.number().int().min(1).max(wizardSteps.length).catch(1),
  productId: optionalId,
  /** Language of the script and the voice. */
  language: z.enum(scriptLanguageIds).catch("en"),
  scriptSettings: scriptSettingsSchema.catch(defaultScriptSettings),
  script: scriptSchema.nullable().catch(null),
  presenterId: optionalId,
  voiceId: optionalId,
  speed: z.number().transform(clampSpeed).catch(voiceSpeed.default),
  tier: z.enum(Constants.public.Enums.ad_tier).catch("standard"),
  broll: z.boolean().catch(true),
  captionStyle: z.enum(ids(captionStyles)).catch("bold-pop"),
  music: z.enum(ids(musicMoods)).catch("upbeat"),
  brandKitId: optionalId,
  endCard: z.boolean().catch(true),
  /** The small visible "AI-generated" label on the video (the file's AI metadata is always added). */
  aiLabel: z.boolean().catch(true),
  /** End-card button text for this ad ("" = the brand kit's call to action). */
  endCardText: z
    .string()
    .max(CTA_MAX_LENGTH)
    .transform((text) => text.replace(/\s+/g, " ").trim())
    .catch(""),
  formats: z
    .array(z.enum(ids(adFormats)))
    .min(1)
    .transform((list) => adFormats.map((format) => format.id).filter((id) => list.includes(id)))
    .catch(["9:16"]),
  /** Ad template id (config/templates.ts), if the ad started from one: its B-roll directions
   * are used (read from the template on the server). */
  template: z.string().max(40).nullable().catch(null),
});

export type AdDraft = z.output<typeof adDraftSchema>;
export type DraftScript = NonNullable<AdDraft["script"]>;

/** A draft with every default filled in (from saved settings, or `{}` for a new one). */
export const readAdDraft = (value: unknown): AdDraft =>
  adDraftSchema.parse(value && typeof value === "object" ? value : {});

/** The hooks chosen for the ad, in order (main ad first). */
export function selectedHooks(script: DraftScript | null) {
  if (!script) return [];
  return script.selected.flatMap((index) => {
    const hook = script.hooks[index];
    return hook && hook.text.trim() ? [hook] : [];
  });
}

/**
 * What is still missing, per step (no entry = the step is done). Used to enable "Next" and,
 * on the server, before generating.
 */
export function draftProblems(draft: AdDraft): Partial<Record<WizardStepId, string>> {
  const problems: Partial<Record<WizardStepId, string>> = {};
  if (!draft.productId) problems.product = "Pick a product, or add one.";

  const script = draft.script;
  if (!script) problems.script = "Write the script first.";
  else if (script.language !== draft.language) {
    problems.script = `Your script is in ${languageById(script.language).name}. Write it again in ${languageById(draft.language).name}.`;
  } else if (selectedHooks(script).length === 0) {
    problems.script = "Tick at least one hook.";
  } else if (!script.body.trim() || !script.cta.trim()) {
    problems.script = "The body and the call to action can't be empty.";
  }

  if (!draft.presenterId) problems.presenter = "Pick a presenter.";
  if (!draft.voiceId) problems.voice = "Pick a voice.";
  if (draft.formats.length === 0) problems.formats = "Pick at least one format.";
  return problems;
}

/** The first step (1-based) that still has a problem, or null when the draft is complete. */
export function firstUnfinishedStep(draft: AdDraft) {
  const problems = draftProblems(draft);
  const index = wizardSteps.findIndex((step) => problems[step.id]);
  return index === -1 ? null : index + 1;
}

/** The order to price with estimateCredits(): one ad, its hook variations, one language. */
export function adOrder(draft: AdDraft): AdConfig {
  return {
    tier: draft.tier,
    variations: 1,
    extraHooks: Math.max(0, selectedHooks(draft.script).length - 1),
    languages: [languageById(draft.language).adLanguage],
  };
}
