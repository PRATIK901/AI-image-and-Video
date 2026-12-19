import { generationStages, typicalStageSeconds, type GenerationStageId } from "@config/generation";
import type { Database } from "@/lib/supabase/types";

// The plan of an ad project, as steps (one job each), and its live timeline. Pure: used by
// the orchestrator (server) and the status page (browser); tested in ad-plan.test.ts.
//
//   shared by every hook variation:   body:voice → body:avatar (+ body:words),  broll:1 … broll:n
//   per ad (main ad + each hook):     hook:<id>:voice → hook:<id>:avatar (+ hook:<id>:words)
//
// The body (said after every hook) is made once; each hook only adds its own short voice-over
// and presenter clip. The render worker joins hook + body + B-roll for every ad.
// "words" = speech-to-text of a voice-over (word timings for the captions; the voice model
// gives none). Optional: if it fails, the ad still goes ahead with estimated caption timing.
//
//   a translation (its own ad):       tr:<id>:hook:voice, tr:<id>:body:voice (+ :words),
//                                     tr:<id>:hook:lipsync:1…, tr:<id>:body:lipsync:1…
//
// A translation re-uses the original's presenter clips and B-roll: the worker cuts the clips and
// the new voice-overs into pieces (a 'lipsync_prep' render task), each piece is lip-synced
// (src/lib/lipsync.ts), and the worker joins them when it puts the ad together.

type JobStatus = Database["public"]["Enums"]["job_status"];
type AdTier = Database["public"]["Enums"]["ad_tier"];

export type StepKind = "voice" | "avatar" | "broll" | "words" | "lipsync";

export const stepNames = {
  bodyVoice: "body:voice",
  bodyAvatar: "body:avatar",
  hookVoice: (variantId: string) => `hook:${variantId}:voice`,
  hookAvatar: (variantId: string) => `hook:${variantId}:avatar`,
  bodyWords: "body:words",
  hookWords: (variantId: string) => `hook:${variantId}:words`,
  broll: (index: number) => `broll:${index}`,
};

export type TranslationPart = "hook" | "body";
export const translationParts: TranslationPart[] = ["hook", "body"];

/** Steps of a translation (each translation is its own ad with its own voice-overs). */
export const translationSteps = {
  voice: (variantId: string, part: TranslationPart) => `tr:${variantId}:${part}:voice`,
  words: (variantId: string, part: TranslationPart) => `tr:${variantId}:${part}:words`,
  /** Piece `index` (from 1) of that part's presenter clip, re-voiced. */
  lipsync: (variantId: string, part: TranslationPart, index: number) =>
    `tr:${variantId}:${part}:lipsync:${index}`,
};

const TRANSLATION_STEP = /^tr:(.+):(hook|body):(voice|words|lipsync:([1-9]\d*))$/;

/** What a translation step is, or null for other steps. */
export function readTranslationStep(step: string) {
  const match = TRANSLATION_STEP.exec(step);
  if (!match) return null;
  return {
    variantId: match[1],
    part: match[2] as TranslationPart,
    kind: match[3].startsWith("lipsync") ? ("lipsync" as const) : (match[3] as "voice" | "words"),
    index: match[4] ? Number(match[4]) : null,
  };
}

/** Lip-sync pieces wait for the worker's cut (not for another job). */
export const isLipsyncStep = (step: string) => readTranslationStep(step)?.kind === "lipsync";

/** Every step of one translation: `pieces` = lip-sync pieces per part. */
export function planTranslationSteps(
  variantId: string,
  pieces: Record<TranslationPart, number>,
  transcripts = false,
): PlannedStep[] {
  return translationParts.flatMap((part): PlannedStep[] => {
    const voice = translationSteps.voice(variantId, part);
    return [
      { step: voice, kind: "voice", variantId, dependsOn: null },
      ...(transcripts
        ? [
            {
              step: translationSteps.words(variantId, part),
              kind: "words" as const,
              variantId,
              dependsOn: voice,
            },
          ]
        : []),
      ...Array.from({ length: pieces[part] }, (_, index) => ({
        step: translationSteps.lipsync(variantId, part, index + 1),
        kind: "lipsync" as const,
        variantId,
        dependsOn: null,
      })),
    ];
  });
}

/** The steps of a translation that exist as jobs (its piece counts were fixed when ordered). */
export const translationStepsOf = (variantId: string, steps: Iterable<string>) =>
  [...steps].filter((step) => readTranslationStep(step)?.variantId === variantId).sort();

/** Steps an ad doesn't wait to succeed (only to end): the caption word timings. */
export const isOptionalStep = (step: string) => step.endsWith(":words");

export type PlannedStep = {
  step: string;
  kind: StepKind;
  /** The ad this step belongs to; null = shared by all of the project's ads. */
  variantId: string | null;
  /** Step that must succeed first (its audio feeds this step), or null. */
  dependsOn: string | null;
};

/**
 * Every step of a project: shared body + B-roll, then each ad's hook. `transcripts` adds the
 * speech-to-text step after each voice-over.
 */
export function planSteps(
  variantIds: string[],
  brollClips: number,
  transcripts = false,
): PlannedStep[] {
  const words = (step: string, variantId: string | null, voice: string): PlannedStep[] =>
    transcripts ? [{ step, kind: "words", variantId, dependsOn: voice }] : [];
  const shared: PlannedStep[] = [
    { step: stepNames.bodyVoice, kind: "voice", variantId: null, dependsOn: null },
    { step: stepNames.bodyAvatar, kind: "avatar", variantId: null, dependsOn: stepNames.bodyVoice },
    ...words(stepNames.bodyWords, null, stepNames.bodyVoice),
    ...Array.from({ length: brollClips }, (_, index) => ({
      step: stepNames.broll(index + 1),
      kind: "broll" as const,
      variantId: null,
      dependsOn: null,
    })),
  ];
  const hooks = variantIds.flatMap((variantId): PlannedStep[] => [
    { step: stepNames.hookVoice(variantId), kind: "voice", variantId, dependsOn: null },
    {
      step: stepNames.hookAvatar(variantId),
      kind: "avatar",
      variantId,
      dependsOn: stepNames.hookVoice(variantId),
    },
    ...words(stepNames.hookWords(variantId), variantId, stepNames.hookVoice(variantId)),
  ]);
  return [...shared, ...hooks];
}

/** The step whose output a step needs, or null. */
export function dependencyOf(step: string): string | null {
  if (step === stepNames.bodyAvatar || step === stepNames.bodyWords) return stepNames.bodyVoice;
  const translation = readTranslationStep(step);
  if (translation) {
    return translation.kind === "words"
      ? translationSteps.voice(translation.variantId, translation.part)
      : null;
  }
  const hook = /^hook:(.+):(avatar|words)$/.exec(step);
  return hook ? stepNames.hookVoice(hook[1]) : null;
}

/** The steps one ad needs before it can be put together. */
export function stepsForVariant(variantId: string, brollClips: number, transcripts = false) {
  return planSteps([variantId], brollClips, transcripts).map((item) => item.step);
}

/**
 * Splits `total` credits over parts by weight (e.g. what each part costs us), in whole credits
 * that add up exactly (largest remainder). Equal parts when every weight is 0.
 */
export function splitCredits(total: number, weights: number[]): number[] {
  if (weights.length === 0) return [];
  const sum = weights.reduce((acc, weight) => acc + Math.max(0, weight), 0);
  const shares = weights.map((weight) =>
    sum > 0 ? (total * Math.max(0, weight)) / sum : total / weights.length,
  );
  const parts = shares.map(Math.floor);
  let left = total - parts.reduce((acc, part) => acc + part, 0);
  const order = shares
    .map((share, index) => ({ index, rest: share - Math.floor(share) }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index);
  for (const { index } of order) {
    if (left <= 0) break;
    parts[index] += 1;
    left -= 1;
  }
  return parts;
}

/**
 * Credits held by each step. The main ad's price covers the shared steps + its own hook; each
 * hook variation's price covers its own hook. Split by what each step costs us (`costs`).
 */
export function creditsPerStep(options: {
  steps: PlannedStep[];
  mainVariantId: string;
  adCredits: number;
  hookCredits: number;
  costs: Record<string, number>;
}) {
  const { steps, mainVariantId, adCredits, hookCredits, costs } = options;
  const result: Record<string, number> = {};
  const assign = (group: PlannedStep[], total: number) => {
    const parts = splitCredits(
      total,
      group.map((item) => costs[item.step] ?? 0),
    );
    group.forEach((item, index) => (result[item.step] = parts[index]));
  };
  assign(
    steps.filter((item) => item.variantId === null || item.variantId === mainVariantId),
    adCredits,
  );
  const extra = new Set(
    steps.flatMap((item) =>
      item.variantId && item.variantId !== mainVariantId ? [item.variantId] : [],
    ),
  );
  for (const variantId of extra) {
    assign(
      steps.filter((item) => item.variantId === variantId),
      hookCredits,
    );
  }
  return result;
}

/** What `quantity` units of a model cost us in USD (e.g. 20 seconds of a presenter model). */
export const modelCostUsd = (
  model: { cost_usd_per_unit: number; unit_size: number },
  quantity: number,
) => (quantity / Math.max(1, model.unit_size)) * model.cost_usd_per_unit;

// ---------- live timeline ----------

export type StageState = "waiting" | "running" | "done" | "failed" | "off";

export type TimelineJob = {
  step: string | null;
  status: JobStatus;
  waiting: boolean;
  created_at: string;
  started_at: string | null;
};

export type TimelineRender = {
  /** 'render' (assembly) or 'lipsync_prep' (a translation's cut, part of its presenter). */
  kind?: string;
  status: JobStatus;
  created_at: string;
  started_at: string | null;
};

export type TimelineStage = {
  id: GenerationStageId;
  label: string;
  state: StageState;
  /** When its first part started running (for the time estimate). */
  startedAt: string | null;
};

/** The newest job of each step. */
export function latestJobs<T extends Pick<TimelineJob, "step" | "created_at">>(jobs: T[]) {
  const latest = new Map<string, T>();
  for (const job of jobs) {
    if (!job.step) continue;
    const current = latest.get(job.step);
    if (!current || job.created_at > current.created_at) latest.set(job.step, job);
  }
  return latest;
}

function stageOf(items: { status: JobStatus; waiting?: boolean }[], expected: number) {
  if (items.some((item) => item.status === "failed")) return "failed";
  if (items.length === expected && items.every((item) => item.status === "succeeded")) {
    return "done";
  }
  if (
    items.some((item) => item.status === "running" || (item.status === "queued" && !item.waiting))
  ) {
    return "running";
  }
  return "waiting";
}

const firstStart = (items: { started_at: string | null }[]) =>
  items
    .map((item) => item.started_at)
    .filter((value): value is string => Boolean(value))
    .sort()[0] ?? null;

/**
 * Voice / Presenter / B-roll / Assembly of one ad, from its jobs and render tasks. For a
 * translation the presenter is the worker's cut + the lip-sync pieces.
 */
export function variantTimeline(options: {
  variantId: string;
  jobs: TimelineJob[];
  renders: TimelineRender[];
  brollClips: number;
  translation?: boolean;
}): TimelineStage[] {
  const latest = latestJobs(options.jobs);
  const pick = (steps: string[]) =>
    steps.flatMap((step) => {
      const job = latest.get(step);
      return job ? [job] : [];
    });
  const { variantId } = options;
  const lipsync = translationStepsOf(variantId, latest.keys()).filter(isLipsyncStep);
  const groups: Record<Exclude<GenerationStageId, "assembly">, string[]> = options.translation
    ? {
        voice: translationParts.map((part) => translationSteps.voice(variantId, part)),
        presenter: lipsync,
        broll: Array.from({ length: options.brollClips }, (_, index) => stepNames.broll(index + 1)),
      }
    : {
        voice: [stepNames.bodyVoice, stepNames.hookVoice(variantId)],
        presenter: [stepNames.bodyAvatar, stepNames.hookAvatar(variantId)],
        broll: Array.from({ length: options.brollClips }, (_, index) => stepNames.broll(index + 1)),
      };
  const prep = options.renders.filter((task) => task.kind === "lipsync_prep");

  return generationStages.map((stage) => {
    if (stage.id === "presenter" && options.translation) {
      // the cut (1 task) + every piece's lip-sync
      const items = [...prep.map((task) => ({ ...task, waiting: false })), ...pick(lipsync)];
      return {
        id: stage.id,
        label: "Lip-sync",
        state: stageOf(items, lipsync.length + 1),
        startedAt: firstStart(items),
      };
    }
    if (stage.id === "assembly") {
      const renders = options.renders.filter((task) => task.kind !== "lipsync_prep");
      return {
        id: stage.id,
        label: stage.label,
        state: renders.length === 0 ? "waiting" : stageOf(renders, renders.length),
        startedAt: firstStart(renders),
      };
    }
    const steps = groups[stage.id];
    if (steps.length === 0) {
      return { id: stage.id, label: stage.label, state: "off", startedAt: null };
    }
    const items = pick(steps);
    return {
      id: stage.id,
      label: stage.label,
      state: stageOf(items, steps.length),
      startedAt: firstStart(items),
    };
  });
}

/**
 * About how many seconds are left: voice → presenter runs alongside B-roll, then assembly.
 * null when a stage failed (it waits for Retry); 0 when everything is done.
 */
export function secondsLeft(
  stages: TimelineStage[],
  tier: AdTier,
  now: number,
  translation = false,
): number | null {
  if (stages.some((stage) => stage.state === "failed")) return null;
  const left = (id: GenerationStageId) => {
    const stage = stages.find((item) => item.id === id);
    const typical =
      id !== "presenter"
        ? typicalStageSeconds[id]
        : translation
          ? typicalStageSeconds.lipsync
          : typicalStageSeconds.presenter[tier];
    if (!stage || stage.state === "done" || stage.state === "off") return 0;
    if (stage.state === "running" && stage.startedAt) {
      const elapsed = (now - new Date(stage.startedAt).getTime()) / 1000;
      return Math.max(15, typical - elapsed);
    }
    return typical;
  };
  const total = Math.max(left("voice") + left("presenter"), left("broll")) + left("assembly");
  return Math.round(total);
}
