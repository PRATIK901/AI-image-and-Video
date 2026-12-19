import "server-only";

import { packFiles, type PackFile, type PackVariant } from "@/lib/ab-pack";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { orderVersions } from "@/lib/versions";

// The finished videos of an ad project, named like the A/B pack (glow-serum_hook2_9x16.mp4),
// read as the signed-in user: Row Level Security only shows ads of their own workspaces.
// Used by the A/B pack (/api/ads/<id>/ab-pack) and single downloads (/api/ads/<id>/download).

export type AdFiles = {
  /** The product's name (else the ad's), which starts every file name. */
  name: string;
  files: (PackFile & { variantId: string })[];
};

/** null when the ad doesn't exist or isn't the user's. */
export async function loadAdFiles(projectId: string): Promise<AdFiles | null> {
  const supabase = await createSupabaseServerClient();
  const [{ data: project }, { data: variants }] = await Promise.all([
    supabase.from("ad_projects").select("id, name, product_id").eq("id", projectId).maybeSingle(),
    supabase
      .from("ad_variants")
      .select(
        "id, kind, parent_variant_id, hook_text, language, outputs, duration_seconds, status, created_at",
      )
      .eq("project_id", projectId)
      .order("created_at"),
  ]);
  if (!project) return null;
  const { data: product } = project.product_id
    ? await supabase.from("products").select("name").eq("id", project.product_id).maybeSingle()
    : { data: null };
  const name = product?.name ?? project.name;

  // hook numbers follow the ad page (src/lib/versions.ts); a translation keeps its version's
  const files = orderVersions(variants ?? []).flatMap(({ variant, hookNumber, translation }) => {
    if (variant.status !== "ready") return [];
    const pack: PackVariant = {
      hookNumber,
      translation,
      hookText: variant.hook_text ?? "",
      language: variant.language,
      durationSeconds: variant.duration_seconds,
      outputs: (variant.outputs ?? {}) as Record<string, string>,
    };
    return packFiles(name, [pack]).map((file) => ({ ...file, variantId: variant.id }));
  });
  return { name, files };
}
