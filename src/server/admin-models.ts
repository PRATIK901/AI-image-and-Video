import "server-only";

import { creditCosts, type CreditProduct } from "@config/pricing";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/types";
import { AdminError } from "@/server/admin";

// /admin/models: the models table (switch on / off, credits, our cost, order, badge) and the
// ad tiers' presets (which presenter, voice and B-roll model each tier uses). Call only after
// requireAdmin(). `npm run db:seed-models` stops when these differ from its file, so an admin
// change isn't silently undone.

const db = () => createSupabaseAdminClient();

type Tier = Database["public"]["Enums"]["ad_tier"];
type ModelType = Database["public"]["Enums"]["model_type"];

const MODEL_COLUMNS =
  "id, slug, name, provider, endpoint_id, type, tier, cost_usd_per_unit, unit, unit_size, credits, credits_per_hook, badge, enabled, sort_order";

/** Every model (enabled or not), by type and order. */
export async function listAdminModels() {
  const { data, error } = await db()
    .from("models")
    .select(MODEL_COLUMNS)
    .order("type")
    .order("sort_order")
    .order("name");
  if (error) throw new Error(`Couldn't list the models: ${error.message}`);
  return data;
}

export type AdminModel = Awaited<ReturnType<typeof listAdminModels>>[number];

/** The three tiers' presets. */
export async function listTierPresets() {
  const { data, error } = await db()
    .from("ad_tier_presets")
    .select(
      "tier, avatar_model_id, voice_model_id, broll_model_id, broll_clips, broll_clip_seconds",
    )
    .order("tier");
  if (error) throw new Error(`Couldn't list the tier presets: ${error.message}`);
  return data;
}

const tierProducts: Record<Tier, CreditProduct> = {
  standard: "standardAd",
  hd: "hdAd",
  premium: "premiumAd",
};
const typeProducts: Partial<Record<ModelType, CreditProduct>> = {
  lipsync: "translateAd",
  background_removal: "backgroundRemove",
  upscale: "upscale",
  animation: "productVideo",
  image: "imageSet",
};

/**
 * The credits our pricing pages show for what this model makes (config/pricing.ts), or null
 * when the pages don't name it. The models table should agree, or customers see one price and
 * pay another.
 */
export function publishedCredits(model: Pick<AdminModel, "type" | "tier">): number | null {
  const product =
    model.type === "avatar" && model.tier ? tierProducts[model.tier] : typeProducts[model.type];
  return product ? creditCosts[product].credits : null;
}

export type ModelChange = {
  enabled: boolean;
  credits: number;
  cost_usd_per_unit: number;
  sort_order: number;
  badge: string | null;
};

/** Saves a model's fields. Returns the values before and after (for the audit log). */
export async function updateModel(modelId: string, change: ModelChange) {
  const { data: before } = await db()
    .from("models")
    .select("id, slug, enabled, credits, cost_usd_per_unit, sort_order, badge")
    .eq("id", modelId)
    .maybeSingle();
  if (!before) throw new AdminError("This model doesn't exist.");

  if (!change.enabled && before.enabled) {
    const { data: presets } = await db()
      .from("ad_tier_presets")
      .select("tier")
      .or(
        `avatar_model_id.eq.${modelId},voice_model_id.eq.${modelId},broll_model_id.eq.${modelId}`,
      );
    if (presets?.length) {
      throw new AdminError(
        `The ${presets.map((preset) => preset.tier).join(" and ")} tier uses this model: pick another model for it first.`,
      );
    }
  }

  const { error } = await db().from("models").update(change).eq("id", modelId);
  if (error) throw new Error(`Couldn't save the model: ${error.message}`);
  const { id, slug, ...old } = before;
  return { id, slug, before: old, after: change };
}

export type PresetChange = {
  avatar_model_id: string;
  voice_model_id: string;
  broll_model_id: string;
  broll_clips: number;
  broll_clip_seconds: number;
};

const slotTypes = {
  avatar_model_id: { type: "avatar", label: "presenter" },
  voice_model_id: { type: "voice", label: "voice" },
  broll_model_id: { type: "video", label: "B-roll" },
} as const;

/**
 * Saves a tier's preset. Each slot must be an enabled model of the right type. The tier's price
 * is its presenter model's credits.
 */
export async function updateTierPreset(tier: Tier, change: PresetChange) {
  const ids = [change.avatar_model_id, change.voice_model_id, change.broll_model_id];
  const [{ data: models }, { data: before }] = await Promise.all([
    db().from("models").select("id, slug, type, enabled").in("id", ids),
    db()
      .from("ad_tier_presets")
      .select("avatar_model_id, voice_model_id, broll_model_id, broll_clips, broll_clip_seconds")
      .eq("tier", tier)
      .maybeSingle(),
  ]);
  if (!before) throw new AdminError("This tier has no preset yet: run npm run db:seed-models.");
  for (const [slot, rule] of Object.entries(slotTypes) as [
    keyof typeof slotTypes,
    (typeof slotTypes)[keyof typeof slotTypes],
  ][]) {
    const model = models?.find((item) => item.id === change[slot]);
    if (!model || model.type !== rule.type) {
      throw new AdminError(`Pick a ${rule.type} model as the ${rule.label}.`);
    }
    if (!model.enabled)
      throw new AdminError(`The ${rule.label} model ${model.slug} is switched off.`);
  }

  const { error } = await db().from("ad_tier_presets").update(change).eq("tier", tier);
  if (error) throw new Error(`Couldn't save the ${tier} preset: ${error.message}`);
  return { before, after: change };
}
