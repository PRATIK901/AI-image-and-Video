import "server-only";

import { cache } from "react";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/types";

// The AI model catalog (models table) and the ad tier presets (ad_tier_presets).
// Filled by scripts/seed-models.ts. `cache` = each query runs once per request.

type Enums = Database["public"]["Enums"];
type ModelRow = Database["public"]["Tables"]["models"]["Row"];
export type ModelType = Enums["model_type"];
export type AdTier = Enums["ad_tier"];

/** A model without our costs (cost_usd_per_unit), so it is safe to pass to the browser. */
export type CatalogModel = Pick<
  ModelRow,
  | "id"
  | "slug"
  | "name"
  | "provider"
  | "endpoint_id"
  | "type"
  | "tier"
  | "unit"
  | "unit_size"
  | "credits"
  | "credits_per_hook"
  | "badge"
  | "description"
  | "enabled"
  | "sort_order"
>;

const MODEL_COLUMNS =
  "id, slug, name, provider, endpoint_id, type, tier, unit, unit_size, credits, credits_per_hook, badge, description, enabled, sort_order";

/** Switched-on models of one type (e.g. "avatar", "voice", "video"), in sort order. */
export const getEnabledModels = cache(async (type: ModelType): Promise<CatalogModel[]> => {
  const { data, error } = await createSupabaseAdminClient()
    .from("models")
    .select(MODEL_COLUMNS)
    .eq("type", type)
    .eq("enabled", true)
    .order("sort_order");
  if (error) throw new Error(`Couldn't load ${type} models: ${error.message}`);
  return data;
});

export type TierPreset = {
  tier: AdTier;
  /** Talking presenter; its `credits` is the price of one ad in this tier. */
  avatar: CatalogModel;
  voice: CatalogModel;
  broll: CatalogModel;
  brollClips: number;
  brollClipSeconds: number;
};

/** All three tier presets with their models (switched-off models included, see `enabled`). */
export const getTierPresets = cache(async (): Promise<TierPreset[]> => {
  const { data, error } = await createSupabaseAdminClient()
    .from("ad_tier_presets")
    // One string literal (not built from parts), so Supabase can type the result.
    .select(
      "tier, broll_clips, broll_clip_seconds, avatar:models!ad_tier_presets_avatar_model_id_fkey(id, slug, name, provider, endpoint_id, type, tier, unit, unit_size, credits, credits_per_hook, badge, description, enabled, sort_order), voice:models!ad_tier_presets_voice_model_id_fkey(id, slug, name, provider, endpoint_id, type, tier, unit, unit_size, credits, credits_per_hook, badge, description, enabled, sort_order), broll:models!ad_tier_presets_broll_model_id_fkey(id, slug, name, provider, endpoint_id, type, tier, unit, unit_size, credits, credits_per_hook, badge, description, enabled, sort_order)",
    )
    .order("tier");
  if (error) throw new Error(`Couldn't load the ad tier presets: ${error.message}`);
  return data.map((row) => ({
    tier: row.tier,
    avatar: row.avatar,
    voice: row.voice,
    broll: row.broll,
    brollClips: row.broll_clips,
    brollClipSeconds: row.broll_clip_seconds,
  }));
});

/**
 * The models a Standard / HD / Premium ad is made with. Throws if the tier has no preset or
 * one of its models is switched off (so an ad is never made with a disabled model).
 */
export async function getTierPreset(tier: AdTier): Promise<TierPreset> {
  const preset = (await getTierPresets()).find((item) => item.tier === tier);
  if (!preset) throw new Error(`No model preset for the ${tier} tier. Run npm run db:seed-models.`);
  const off = [preset.avatar, preset.voice, preset.broll].filter((model) => !model.enabled);
  if (off.length > 0) {
    throw new Error(
      `The ${tier} preset uses switched-off models: ${off.map((model) => model.slug).join(", ")}.`,
    );
  }
  return preset;
}
