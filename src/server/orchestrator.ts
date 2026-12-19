import "server-only";

import { randomUUID } from "node:crypto";
import { brandKitDefaults } from "@config/brand-kit";
import { siteConfig } from "@config/site";
import { languageById } from "@config/scripts";
import type { LanguageBoost } from "@config/voices";
import { readAdDraft, selectedHooks, type AdDraft } from "@/lib/ad-draft";
import {
  creditsPerStep,
  dependencyOf,
  isOptionalStep,
  latestJobs,
  modelCostUsd,
  planSteps,
  stepNames,
  stepsForVariant,
  type PlannedStep,
} from "@/lib/ad-plan";
import {
  asJson,
  avatarInput,
  brollInput,
  jobFile,
  jobSeconds,
  jobWords,
  transcriptInput,
  type RenderAsset,
  type RenderTaskInput,
} from "@/lib/generation-inputs";
import { getPublicUrl } from "@/lib/r2";
import { speakingSeconds } from "@/lib/script-timing";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/types";
import { writeBrollPrompts } from "@/server/broll-prompts";
import { failJob, JobError, prepareJob, submitJob } from "@/server/jobs";
import { getEnabledModels, getTierPreset } from "@/server/models";
import { speechInput } from "@/server/tts";

// The ad orchestrator: turns an ad project into finished ads.
//
//   startAdGeneration()  (generateAd action)  project → active, one ad per chosen hook, then
//                        every step's job is prepared at once (credits held per step) and the
//                        ones that wait for nothing are sent: the voice-overs and B-roll clips.
//   advanceAd()          (fal webhook, cron)  sends presenter clips (and the speech-to-text of
//                        the captions) whose voice-over is ready,
//                        cancels (refunds) the ones whose voice-over failed, marks ads that lost
//                        a part as failed ("Needs retry") and creates the render tasks of ads
//                        whose parts are all ready. Safe to call any time, any number of times.
//   retryVariant()       (Retry button)  makes the failed parts of one ad again (credits held
//                        again), or puts its failed render tasks back in the worker's queue.
//   addHookVariations()  ("Make more variations")  new hook variations of a finished ad: only
//                        each new hook's voice + presenter clip is made (the tier's extra-hook
//                        price); the body, B-roll and settings already made are reused.
//
// Steps (src/lib/ad-plan.ts): the body (body + CTA) is voiced and presented ONCE for all hook
// variations and the B-roll is shared; each ad adds only its own hook's voice + presenter clip.
// The render worker joins hook + body + B-roll per ad and format. A failed step refunds only its
// own credits (finish_job), so a retry never charges for the parts that worked.
// Caption word timings ("words" steps, a speech-to-text model) are optional: an ad waits for
// them to end, but goes ahead if they failed (the worker then estimates the timing).

type JobRow = Database["public"]["Tables"]["jobs"]["Row"];
type VariantRow = Database["public"]["Tables"]["ad_variants"]["Row"];
type JobKind = Database["public"]["Enums"]["job_kind"];
type Variant = Pick<
  VariantRow,
  "id" | "kind" | "hook_text" | "language" | "formats" | "watermarked" | "status"
>;

export type AdGenerationOrder = {
  workspaceId: string;
  userId: string;
  /** The draft's ad_projects row. */
  projectId: string;
  /** A complete draft (draftProblems() found nothing). */
  draft: AdDraft;
  /** Free-trial ads carry a watermark. */
  watermarked: boolean;
};

export type OrchestratorErrorCode =
  "NOT_READY" | "ALREADY_STARTED" | "SAVE_FAILED" | "NOT_FOUND" | "NOTHING_TO_RETRY" | "LIMIT";

export class OrchestratorError extends Error {
  constructor(
    message: string,
    readonly code: OrchestratorErrorCode,
  ) {
    super(message);
    this.name = "OrchestratorError";
  }
}

const db = () => createSupabaseAdminClient();

/** What an ad that lost a part says (the app shows "Needs retry" and a Retry button). */
export const NEEDS_RETRY =
  "Part of this ad didn't work and its credits were refunded. Press Retry to make it again.";

const kindOf: Record<PlannedStep["kind"], JobKind> = {
  voice: "voice",
  avatar: "avatar",
  broll: "broll",
  words: "transcript",
};

// ---------------------------------------------------------------------------
// start
// ---------------------------------------------------------------------------

/** Starts making the ad. Returns the ids of the ads it created (main ad first). */
export async function startAdGeneration(order: AdGenerationOrder) {
  const { draft } = order;
  const script = draft.script;
  const hooks = selectedHooks(script);
  if (!script || hooks.length === 0 || !draft.presenterId || !draft.voiceId) {
    throw new OrchestratorError("This draft isn't finished.", "NOT_READY");
  }

  // draft → active, only once (a double click or a second tab finds it already started)
  const { data: started, error: startError } = await db()
    .from("ad_projects")
    .update({
      status: "active",
      settings: draft,
      // checked by generateAd(); the foreign keys also keep them inside the workspace
      product_id: draft.productId,
      brand_kit_id: draft.brandKitId,
    })
    .eq("id", order.projectId)
    .eq("workspace_id", order.workspaceId)
    .eq("status", "draft")
    .select("id");
  if (startError) throw new OrchestratorError(startError.message, "SAVE_FAILED");
  if (started.length === 0) {
    throw new OrchestratorError("This ad was already sent for generation.", "ALREADY_STARTED");
  }

  const mainId = randomUUID();
  const rest = `${script.body.trim()}\n\n${script.cta.trim()}`;
  const variants = hooks.map((hook, index) => ({
    id: index === 0 ? mainId : randomUUID(),
    workspace_id: order.workspaceId,
    project_id: order.projectId,
    parent_variant_id: index === 0 ? null : mainId,
    kind: index === 0 ? ("original" as const) : ("hook" as const),
    hook_text: hook.text.trim(),
    // what is said after the hook: the shared body and the call to action
    script: rest,
    language: languageById(draft.language).adLanguage,
    presenter_id: draft.presenterId,
    voice_id: draft.voiceId,
    tier: draft.tier,
    formats: draft.formats,
    status: "queued" as const,
    watermarked: order.watermarked,
    created_by: order.userId,
  }));
  // one insert = all or nothing
  const { error: insertError } = await db().from("ad_variants").insert(variants);
  if (insertError) {
    // give the draft back, so the user can try again
    await db().from("ad_projects").update({ status: "draft" }).eq("id", order.projectId);
    throw new OrchestratorError(insertError.message, "SAVE_FAILED");
  }

  const variantIds = variants.map((variant) => variant.id);
  const held: string[] = [];
  try {
    const project = await loadProject(order.projectId);
    const plan = await buildPlan(project, []);
    await prepareSteps(project, plan.steps, held);
  } catch (error) {
    // Setting up broke half-way: what was held is refunded and the ads wait for Retry
    // (which sets up every missing part).
    console.error(`Ad ${order.projectId}: couldn't set up its jobs`, error);
    await cancelJobs(held);
    await db()
      .from("ad_variants")
      .update({ status: "failed", error: NEEDS_RETRY })
      .in("id", variantIds);
    return { variantIds };
  }
  await advanceAd(order.projectId);
  return { variantIds };
}

// ---------------------------------------------------------------------------
// the plan: what each step sends and what it holds
// ---------------------------------------------------------------------------

type Project = {
  id: string;
  workspaceId: string;
  draft: AdDraft;
  productId: string | null;
  brandKitId: string | null;
  variants: Variant[];
  mainId: string;
};

async function loadProject(projectId: string): Promise<Project> {
  const [{ data: project }, { data: variants, error }] = await Promise.all([
    db()
      .from("ad_projects")
      .select("id, workspace_id, settings, product_id, brand_kit_id")
      .eq("id", projectId)
      .maybeSingle(),
    db()
      .from("ad_variants")
      .select("id, kind, hook_text, language, formats, watermarked, status")
      .eq("project_id", projectId)
      .order("created_at"),
  ]);
  if (!project) throw new OrchestratorError("This ad doesn't exist.", "NOT_FOUND");
  if (error) throw new Error(`Couldn't load the ads: ${error.message}`);
  const main = variants.find((variant) => variant.kind === "original") ?? variants[0];
  if (!main) throw new OrchestratorError("This ad has no variations.", "NOT_FOUND");
  return {
    id: project.id,
    workspaceId: project.workspace_id,
    draft: readAdDraft(project.settings),
    productId: project.product_id,
    brandKitId: project.brand_kit_id,
    variants,
    mainId: main.id,
  };
}

type StepRequest = {
  step: string;
  kind: JobKind;
  modelId: string;
  /** Shared parts belong to (are paid by) the main ad. */
  variantId: string;
  input: Record<string, unknown>;
  credits: number;
};

const brollIndex = (step: string) => Number(step.split(":")[1]) - 1;

/**
 * Every step of the project: which model, what it is sent, how many credits it holds. The
 * B-roll prompts of `existing` jobs are reused (a retry doesn't ask the text model again).
 * Built from the current tier preset, so a retry uses the model that runs the tier today.
 */
async function buildPlan(project: Project, existing: Pick<JobRow, "step" | "input">[]) {
  const { draft, mainId } = project;
  const script = draft.script;
  if (!script || !draft.presenterId || !draft.voiceId) {
    throw new OrchestratorError("This ad's settings are incomplete.", "NOT_READY");
  }
  const preset = await getTierPreset(draft.tier);

  const [{ data: presenter }, { data: voice }, { data: product }, { data: images }] =
    await Promise.all([
      db().from("presenters").select("source_image_key").eq("id", draft.presenterId).maybeSingle(),
      db()
        .from("voices")
        .select("provider_voice_id, language_boost, model_id")
        .eq("id", draft.voiceId)
        .maybeSingle(),
      db()
        .from("products")
        .select("name, brand, description, benefits")
        .eq("id", project.productId ?? "")
        .maybeSingle(),
      db()
        .from("product_images")
        .select("storage_key")
        .eq("product_id", project.productId ?? "")
        .order("sort_order"),
    ]);
  if (!presenter) throw new OrchestratorError("The presenter is gone.", "NOT_READY");
  if (!voice) throw new OrchestratorError("The voice is gone.", "NOT_READY");
  const photos = images ?? [];

  // B-roll animates product photos: none without one (generateAd asks for a photo)
  const brollClips = draft.broll && product && photos.length > 0 ? preset.brollClips : 0;
  // caption word timings: the first switched-on speech-to-text model (none = estimated timing)
  const [transcriber] = await getEnabledModels("transcription");
  const planned = planSteps(
    project.variants.map((variant) => variant.id),
    brollClips,
    Boolean(transcriber),
  );

  const voiceModelId = voice.model_id ?? preset.voice.id;
  // our costs: only to split the ad's credits fairly between its parts
  const { data: models, error } = await db()
    .from("models")
    .select("id, endpoint_id, cost_usd_per_unit, unit_size")
    .in("id", [
      voiceModelId,
      preset.avatar.id,
      preset.broll.id,
      ...(transcriber ? [transcriber.id] : []),
    ]);
  if (error) throw new Error(`Couldn't load the models: ${error.message}`);
  const model = (id: string) => {
    const found = models.find((item) => item.id === id);
    if (!found) throw new Error(`Model ${id} is missing.`);
    return found;
  };
  const voiceModel = model(voiceModelId);
  const avatarModel = model(preset.avatar.id);
  const brollModel = model(preset.broll.id);

  const body = `${script.body.trim()}\n\n${script.cta.trim()}`;
  const hookText = (variantId: string) =>
    project.variants.find((variant) => variant.id === variantId)?.hook_text?.trim() ?? "";

  // B-roll prompts: reuse what was written before, else one call to the text model
  const prompts = new Map<string, string>();
  for (const job of existing) {
    const prompt = (job.input as { prompt?: unknown } | null)?.prompt;
    if (job.step?.startsWith("broll:") && typeof prompt === "string") prompts.set(job.step, prompt);
  }
  const brollSteps = planned.filter((item) => item.kind === "broll").map((item) => item.step);
  if (product && brollSteps.some((step) => !prompts.has(step))) {
    const written = await writeBrollPrompts(product, `${hookText(mainId)}\n${body}`, brollClips);
    for (const step of brollSteps) {
      if (!prompts.has(step)) prompts.set(step, written[brollIndex(step)] ?? written[0]);
    }
  }

  const costs: Record<string, number> = {};
  const requests = planned.map((item) => {
    const text = item.variantId ? hookText(item.variantId) : body;
    let modelId: string;
    let input: Record<string, unknown>;
    if (item.kind === "voice") {
      modelId = voiceModel.id;
      input = speechInput(
        text,
        { voiceId: voice.provider_voice_id, languageBoost: voice.language_boost as LanguageBoost },
        draft.speed,
      );
      costs[item.step] = modelCostUsd(voiceModel, text.length);
    } else if (item.kind === "words" && transcriber) {
      modelId = transcriber.id;
      // the audio URL is added when the voice-over is ready (advanceAd)
      input = transcriptInput(transcriber.endpoint_id, {
        language: languageById(draft.language).adLanguage,
      });
      costs[item.step] = modelCostUsd(
        model(transcriber.id),
        speakingSeconds(text, draft.language, draft.speed),
      );
    } else if (item.kind === "avatar") {
      modelId = avatarModel.id;
      // the audio URL is added when the voice-over is ready (advanceAd)
      input = avatarInput(avatarModel.endpoint_id, {
        imageUrl: getPublicUrl(presenter.source_image_key),
      });
      costs[item.step] = modelCostUsd(
        avatarModel,
        speakingSeconds(text, draft.language, draft.speed),
      );
    } else {
      modelId = brollModel.id;
      input = brollInput(brollModel.endpoint_id, {
        imageUrl: getPublicUrl(photos[brollIndex(item.step) % photos.length].storage_key),
        prompt: prompts.get(item.step) ?? "",
        seconds: preset.brollClipSeconds,
      });
      costs[item.step] = modelCostUsd(brollModel, preset.brollClipSeconds);
    }
    return { item, modelId, input };
  });

  const credits = creditsPerStep({
    steps: planned,
    mainVariantId: mainId,
    adCredits: preset.avatar.credits,
    hookCredits: preset.avatar.credits_per_hook ?? 0,
    costs,
  });
  const steps = requests.map(({ item, modelId, input }): StepRequest => ({
    step: item.step,
    kind: kindOf[item.kind],
    modelId,
    variantId: item.variantId ?? mainId,
    input,
    credits: credits[item.step] ?? 0,
  }));
  return { steps, brollClips, transcripts: Boolean(transcriber) };
}

/** Saves each step's job and holds its credits; `held` collects the new job ids. */
async function prepareSteps(project: Project, steps: StepRequest[], held: string[]) {
  for (const request of steps) {
    try {
      const { jobId } = await prepareJob({
        workspaceId: project.workspaceId,
        kind: request.kind,
        modelId: request.modelId,
        input: request.input,
        credits: request.credits,
        adVariantId: request.variantId,
        adProjectId: project.id,
        step: request.step,
      });
      held.push(jobId);
    } catch (error) {
      // a second Retry click already made this step: fine
      if (error instanceof JobError && error.code === "STEP_TAKEN") continue;
      throw error;
    }
  }
}

/** Fails (refunds) prepared jobs that were never sent. */
async function cancelJobs(jobIds: string[]) {
  for (const jobId of jobIds) {
    await failJob(jobId, "Not started: setting up the ad failed.");
  }
}

// ---------------------------------------------------------------------------
// advance
// ---------------------------------------------------------------------------

type ProjectJob = Pick<
  JobRow,
  "id" | "step" | "status" | "waiting" | "output" | "input" | "created_at"
>;

async function loadJobs(projectId: string): Promise<ProjectJob[]> {
  const { data, error } = await db()
    .from("jobs")
    .select("id, step, status, waiting, output, input, created_at")
    .eq("ad_project_id", projectId);
  if (error) throw new Error(`Couldn't load the ad's jobs: ${error.message}`);
  return data;
}

const brollCount = (jobs: { step: string | null }[]) =>
  new Set(jobs.flatMap((job) => (job.step?.startsWith("broll:") ? [job.step] : []))).size;

const ended = (job: ProjectJob | undefined) =>
  job?.status === "succeeded" || job?.status === "failed";

/**
 * Moves an ad project forward. Idempotent: every change is guarded (a job is sent once,
 * finish_job ends a job once, render tasks are unique per ad and format).
 */
export async function advanceAd(projectId: string) {
  let jobs = await loadJobs(projectId);
  let latest = latestJobs(jobs);

  // 1. presenter clips (and anything else) waiting to be sent
  let changed = false;
  for (const job of latest.values()) {
    if (!job.waiting || job.status !== "queued" || !job.step) continue;
    const dependency = dependencyOf(job.step);
    const before = dependency ? latest.get(dependency) : undefined;
    if (dependency && (!before || before.status === "queued" || before.status === "running")) {
      continue; // its voice-over isn't ready yet
    }
    changed = true;
    if (before?.status === "failed") {
      await failJob(job.id, "Not started: its voice-over failed.");
      continue;
    }
    const audio = before ? jobFile(before.output) : null;
    if (before && !audio) {
      await failJob(job.id, "Not started: its voice-over has no audio file.");
      continue;
    }
    try {
      await submitJob(job.id, audio ? { audio_url: audio.url } : {});
    } catch (error) {
      // the provider refused: that job is failed + refunded, the ad shows "Needs retry"
      if (!(error instanceof JobError)) throw error;
    }
  }
  if (changed) {
    jobs = await loadJobs(projectId);
    latest = latestJobs(jobs);
  }

  // 2. each ad: a failed part → needs retry; every part ready → render tasks
  const [project, { data: renders }] = await Promise.all([
    loadProject(projectId),
    db().from("render_tasks").select("ad_variant_id").eq("ad_project_id", projectId),
  ]);
  const assembling = new Set((renders ?? []).map((task) => task.ad_variant_id));
  const clips = brollCount(jobs);

  for (const variant of project.variants) {
    // once its render tasks exist, a database trigger keeps the ad's status
    if (assembling.has(variant.id)) continue;
    const steps = stepsForVariant(variant.id, clips, true);
    const parts = steps.filter((step) => !isOptionalStep(step)).map((step) => latest.get(step));
    // optional steps that were never set up (no speech-to-text model at the time) aren't
    // waited for: those captions get estimated timing
    const optional = steps.filter(isOptionalStep).flatMap((step) => latest.get(step) ?? []);
    if (parts.some((job) => job?.status === "failed")) {
      if (variant.status !== "failed") await setVariant(variant.id, "failed", NEEDS_RETRY);
    } else if (parts.every((job) => job?.status === "succeeded") && optional.every(ended)) {
      await createRenderTasks(project, variant, latest, clips);
    } else if (parts.every(Boolean) && variant.status !== "generating") {
      await setVariant(variant.id, "generating", null);
    }
  }
}

async function setVariant(id: string, status: VariantRow["status"], error: string | null) {
  const { error: saveError } = await db()
    .from("ad_variants")
    .update({ status, error })
    .eq("id", id);
  if (saveError) throw new Error(`Couldn't update ad ${id}: ${saveError.message}`);
}

async function loadBrandKit(brandKitId: string | null): Promise<RenderTaskInput["brandKit"]> {
  if (!brandKitId) return null;
  const { data: kit } = await db()
    .from("brand_kits")
    .select(
      "name, logo_key, logo_dark_key, primary_color, secondary_color, accent_color, font, cta_text, end_card_style, website_url, instagram_handle",
    )
    .eq("id", brandKitId)
    .maybeSingle();
  if (!kit) return null;
  return {
    name: kit.name,
    logoKey: kit.logo_key,
    logoDarkKey: kit.logo_dark_key,
    colors: {
      primary: kit.primary_color ?? brandKitDefaults.primaryColor,
      secondary: kit.secondary_color ?? brandKitDefaults.secondaryColor,
      accent: kit.accent_color ?? brandKitDefaults.accentColor,
    },
    font: kit.font ?? brandKitDefaults.font,
    ctaText: kit.cta_text,
    endCardStyle: kit.end_card_style ?? brandKitDefaults.endCardStyle,
    website: kit.website_url,
    instagram: kit.instagram_handle,
  };
}

/** One render task per format of the ad, with every file the worker needs. */
async function createRenderTasks(
  project: Project,
  variant: Variant,
  latest: Map<string, ProjectJob>,
  brollClips: number,
) {
  const script = project.draft.script;
  if (!script) return;
  const asset = (step: string): RenderAsset => {
    const job = latest.get(step);
    const file = job ? jobFile(job.output) : null;
    if (!job || !file) throw new Error(`Step ${step} has no file.`);
    return { ...file, seconds: jobSeconds(job.output) };
  };
  // what the speech-to-text heard (null: that step failed or wasn't planned → estimated timing)
  const words = (step: string) => {
    const job = latest.get(step);
    return job?.status === "succeeded" ? jobWords(job.output) : null;
  };

  const { draft } = project;
  const input: Omit<RenderTaskInput, "format"> = {
    version: 2,
    projectId: project.id,
    variantId: variant.id,
    formats: variant.formats,
    segments: {
      hook: {
        voice: asset(stepNames.hookVoice(variant.id)),
        presenter: asset(stepNames.hookAvatar(variant.id)),
        text: variant.hook_text ?? "",
        words: words(stepNames.hookWords(variant.id)),
      },
      body: {
        voice: asset(stepNames.bodyVoice),
        presenter: asset(stepNames.bodyAvatar),
        text: script.body.trim(),
        cta: script.cta.trim(),
        words: words(stepNames.bodyWords),
      },
    },
    broll: Array.from({ length: brollClips }, (_, index) => asset(stepNames.broll(index + 1))),
    language: variant.language,
    captions: { style: draft.captionStyle },
    music: draft.music,
    endCard: draft.endCard,
    brandKit: await loadBrandKit(project.brandKitId),
    watermark: variant.watermarked,
    watermarkText: variant.watermarked ? `Made with ${siteConfig.name} · Free trial` : null,
    aiLabel: true,
    targetSeconds: draft.scriptSettings.duration,
  };
  const { error } = await db()
    .from("render_tasks")
    .upsert(
      variant.formats.map((format) => ({
        workspace_id: project.workspaceId,
        ad_project_id: project.id,
        ad_variant_id: variant.id,
        format,
        input: asJson({ ...input, format }),
      })),
      // a second advanceAd() at the same moment changes nothing
      { onConflict: "ad_variant_id,format", ignoreDuplicates: true },
    );
  if (error) throw new Error(`Couldn't create the render tasks: ${error.message}`);
}

/** After a job ends (webhook / cron): moves its ad project forward, if it belongs to one. */
export async function advanceAfterJob(jobId: string) {
  const { data } = await db().from("jobs").select("ad_project_id").eq("id", jobId).maybeSingle();
  if (data?.ad_project_id) await advanceAd(data.ad_project_id);
}

/** Cron rescue: moves forward every ad still being made (a missed webhook, a lost call). */
export async function advanceActiveAds(limit = 50) {
  const { data, error } = await db()
    .from("ad_variants")
    .select("project_id")
    .in("status", ["queued", "generating"])
    .order("updated_at")
    .limit(limit);
  if (error) throw new Error(`Couldn't list the ads being made: ${error.message}`);
  const projects = [...new Set(data.map((row) => row.project_id))];
  const results = await Promise.allSettled(projects.map((id) => advanceAd(id)));
  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(`Ad ${projects[index]}: couldn't move it forward`, result.reason);
    }
  });
  return { advanced: projects.length };
}

// ---------------------------------------------------------------------------
// retry
// ---------------------------------------------------------------------------

/**
 * Makes the failed (or missing) parts of one ad again, holding their credits again, or puts
 * its failed render tasks back in the worker's queue. Throws CreditError without the credits.
 */
export async function retryVariant(workspaceId: string, variantId: string) {
  const { data: variant } = await db()
    .from("ad_variants")
    .select("id, project_id, status")
    .eq("id", variantId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (!variant) throw new OrchestratorError("This ad doesn't exist.", "NOT_FOUND");
  if (variant.status !== "failed") {
    throw new OrchestratorError("This ad doesn't need a retry.", "NOTHING_TO_RETRY");
  }

  // putting the video together failed: back to the worker (the trigger shows "rendering")
  const { data: renders, error: renderError } = await db()
    .from("render_tasks")
    .update({
      status: "queued",
      error: null,
      worker_id: null,
      attempts: 0,
      retry_at: null,
      heartbeat_at: null,
      started_at: null,
      finished_at: null,
    })
    .eq("ad_variant_id", variantId)
    .eq("status", "failed")
    .select("id");
  if (renderError) throw new Error(`Couldn't retry the assembly: ${renderError.message}`);
  if (renders.length > 0) return { retried: renders.length };

  const project = await loadProject(variant.project_id);
  const jobs = await loadJobs(project.id);
  const latest = latestJobs(jobs);
  const plan = await buildPlan(project, jobs);
  const needed = new Set(stepsForVariant(variantId, plan.brollClips, plan.transcripts));
  const redo = plan.steps.filter((request) => {
    if (!needed.has(request.step)) return false;
    const job = latest.get(request.step);
    return !job || job.status === "failed";
  });

  if (redo.length > 0) {
    const held: string[] = [];
    try {
      await prepareSteps(project, redo, held);
    } catch (error) {
      // e.g. not enough credits: give back what this retry held, keep "Needs retry"
      await cancelJobs(held);
      throw error;
    }
  }
  // sends what can go now and moves this ad (and others that shared a failed part) back to
  // "generating"
  await advanceAd(project.id);
  return { retried: redo.length };
}

// ---------------------------------------------------------------------------
// more variations
// ---------------------------------------------------------------------------

export type HookVariationOrder = {
  workspaceId: string;
  userId: string;
  projectId: string;
  /** The new hooks' text (checked by the caller: moderated, not empty, not already an ad). */
  hooks: string[];
  /** Most ads the project may have in all (config/ad-style.ts moreVariations.maxAds). */
  maxAds: number;
};

/**
 * Adds hook variations to a finished ad: same body, B-roll, presenter, voice and settings,
 * new first seconds. Holds the tier's extra-hook price per new ad (throws CreditError
 * without the credits; nothing is left behind then). Returns the new ads' ids.
 */
export async function addHookVariations(order: HookVariationOrder) {
  const project = await loadProject(order.projectId);
  if (project.workspaceId !== order.workspaceId) {
    throw new OrchestratorError("This ad doesn't exist.", "NOT_FOUND");
  }
  const { draft } = project;
  const main = project.variants.find((variant) => variant.id === project.mainId);
  // its body and B-roll must be made (and not being re-made) before new hooks can use them
  if (main?.status !== "ready" || !draft.presenterId || !draft.voiceId) {
    throw new OrchestratorError("Wait until the main ad is ready.", "NOT_READY");
  }
  if (project.variants.length + order.hooks.length > order.maxAds) {
    throw new OrchestratorError(`An ad can have at most ${order.maxAds} versions.`, "LIMIT");
  }

  const script = draft.script;
  const variants = order.hooks.map((text) => ({
    id: randomUUID(),
    workspace_id: project.workspaceId,
    project_id: project.id,
    parent_variant_id: main.id,
    kind: "hook" as const,
    hook_text: text.trim(),
    script: script ? `${script.body.trim()}\n\n${script.cta.trim()}` : null,
    language: main.language,
    presenter_id: draft.presenterId,
    voice_id: draft.voiceId,
    tier: draft.tier,
    formats: main.formats,
    status: "queued" as const,
    watermarked: main.watermarked,
    created_by: order.userId,
  }));
  const { error: insertError } = await db().from("ad_variants").insert(variants);
  if (insertError) throw new OrchestratorError(insertError.message, "SAVE_FAILED");

  const added = new Set<string>(variants.map((variant) => variant.id));
  const held: string[] = [];
  try {
    const withNew = await loadProject(project.id);
    const plan = await buildPlan(withNew, await loadJobs(project.id));
    // only the new hooks' own steps: the shared body and B-roll are already made
    await prepareSteps(
      withNew,
      plan.steps.filter((request) => added.has(request.variantId)),
      held,
    );
  } catch (error) {
    // e.g. not enough credits: give back what was held and remove the new ads again
    await cancelJobs(held);
    await db()
      .from("ad_variants")
      .delete()
      .in("id", [...added]);
    throw error;
  }
  await advanceAd(project.id);
  return { variantIds: [...added] };
}
