import "server-only";

import { mediaUrl, outputUrls } from "@/lib/media-url";
import { mediaBaseOrNull } from "@/lib/r2";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// The public view-only page of a shared ad (/v/<share id>). Anyone with the link may watch,
// nobody needs to sign in, so this reads with the service role — and returns only what the
// page shows: the product's name and the finished videos (never the team's ad name, script,
// costs or anything of other ads). The id is long and random (src/server/ads.ts newShareId).

export type SharedVersion = {
  id: string;
  label: string;
  hook: string | null;
  poster: string | null;
  sources: Record<string, string>;
  formats: string[];
};

export type SharedAd = { title: string; brand: string | null; versions: SharedVersion[] };

const SHARE_ID = /^[A-Za-z0-9_-]{20,64}$/;

/** null when there is no such shared ad (wrong link, sharing turned off, ad deleted). */
export async function getSharedAd(shareId: string): Promise<SharedAd | null> {
  if (!SHARE_ID.test(shareId)) return null;
  const db = createSupabaseAdminClient();
  const { data: project } = await db
    .from("ad_projects")
    .select("id, products(name, brand)")
    .eq("share_id", shareId)
    .neq("status", "draft")
    .maybeSingle();
  if (!project) return null;

  const { data: variants } = await db
    .from("ad_variants")
    .select("id, kind, hook_text, status, outputs, thumbnail_key, formats, created_at")
    .eq("project_id", project.id)
    .order("created_at");
  const base = mediaBaseOrNull();
  // numbers as in the app and the A/B pack: main ad = hook 1, then the variations in order
  const ordered = [...(variants ?? [])].sort(
    (a, b) => Number(b.kind === "original") - Number(a.kind === "original"),
  );
  const versions = ordered.flatMap((variant, index): SharedVersion[] => {
    const sources = base ? outputUrls(base, variant.outputs) : {};
    if (variant.status !== "ready" || Object.keys(sources).length === 0) return [];
    return [
      {
        id: variant.id,
        label: `Hook ${index + 1}`,
        hook: variant.hook_text,
        poster: base && variant.thumbnail_key ? mediaUrl(base, variant.thumbnail_key) : null,
        sources,
        formats: variant.formats,
      },
    ];
  });
  return {
    title: project.products?.name ?? "Video ad",
    brand: project.products?.brand ?? null,
    versions,
  };
}
