"use server";

import { z } from "zod";
import { adminProblem, requireAdmin, type AdminResult } from "@/server/admin";
import { logAdminAction } from "@/server/admin-audit";
import { updateModel, updateTierPreset } from "@/server/admin-models";

// /admin/models: change a model or a tier preset. Admin only: every action checks
// requireAdmin() first and writes the audit log (with the values before and after).

const modelSchema = z.object({
  modelId: z.uuid(),
  enabled: z.boolean(),
  credits: z.coerce.number().int().min(0, "Credits can't be negative.").max(100_000),
  cost_usd_per_unit: z.coerce.number().min(0, "The cost can't be negative.").max(1000),
  sort_order: z.coerce.number().int().min(-1000).max(1000),
  badge: z
    .string()
    .trim()
    .max(20, "Keep the badge under 20 characters.")
    .transform((value) => value || null),
});

export async function adminUpdateModel(input: z.input<typeof modelSchema>): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = modelSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { modelId, ...change } = parsed.data;
  try {
    const result = await updateModel(modelId, change);
    await logAdminAction({
      actorId: admin.id,
      action: "admin.model_updated",
      target: { table: "models", id: modelId },
      details: { slug: result.slug, before: result.before, after: result.after },
    });
    return { ok: `${result.slug} saved.` };
  } catch (error) {
    return adminProblem(error, "update model");
  }
}

const presetSchema = z.object({
  tier: z.enum(["standard", "hd", "premium"]),
  avatar_model_id: z.uuid(),
  voice_model_id: z.uuid(),
  broll_model_id: z.uuid(),
  broll_clips: z.coerce.number().int().min(0).max(6),
  broll_clip_seconds: z.coerce.number().int().min(3).max(15),
});

export async function adminUpdatePreset(input: z.input<typeof presetSchema>): Promise<AdminResult> {
  const admin = await requireAdmin();
  const parsed = presetSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { tier, ...change } = parsed.data;
  try {
    const result = await updateTierPreset(tier, change);
    await logAdminAction({
      actorId: admin.id,
      action: "admin.tier_preset_updated",
      target: { table: "ad_tier_presets", id: tier },
      details: { before: result.before, after: result.after },
    });
    return { ok: `The ${tier} preset is saved. New ads use it from now on.` };
  } catch (error) {
    return adminProblem(error, "update preset");
  }
}
