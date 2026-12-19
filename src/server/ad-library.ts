import "server-only";

import type { AdStateId } from "@config/ad-library";
import { adState, createdSince, filterValue, likePattern, type AdFilters } from "@/lib/ad-library";
import { publicUrlOrNull } from "@/lib/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// The ad library (/app/ads): one card per ad project (main ad + its hook variations), with
// the filters, search and sort from the address. Read as the signed-in user (Row Level
// Security keeps it to their workspace). Drafts live in Create ad, not here.

export type LibraryAd = {
  id: string;
  name: string;
  createdAt: string;
  productName: string | null;
  /** Script language id ("en", "hi", "hinglish") and tier, from the ad's settings. */
  language: string | null;
  tier: string | null;
  state: AdStateId;
  ready: number;
  total: number;
  /** The main ad's poster and a video to play on hover (null until it is rendered). */
  poster: string | null;
  preview: string | null;
  shared: boolean;
};

/** Ads that match the filters, and whether there are more than `filters.show`. */
export async function listLibraryAds(
  workspaceId: string,
  filters: AdFilters,
  now: Date,
): Promise<{ ads: LibraryAd[]; more: boolean }> {
  const supabase = await createSupabaseServerClient();

  // search: the ad's name, or the hook of any of its ads
  let hookMatches: string[] = [];
  if (filters.q) {
    const { data } = await supabase
      .from("ad_variants")
      .select("project_id")
      .eq("workspace_id", workspaceId)
      .ilike("hook_text", likePattern(filters.q))
      .limit(500);
    hookMatches = [...new Set((data ?? []).map((row) => row.project_id))];
  }

  let query = supabase
    .from("ad_projects")
    .select(
      "id, name, created_at, share_id, language:settings->>language, tier:settings->>tier, products(name), ad_variants(kind, status, thumbnail_key, outputs, created_at)",
    )
    .eq("workspace_id", workspaceId)
    .neq("status", "draft");
  if (filters.product) query = query.eq("product_id", filters.product);
  if (filters.language) query = query.eq("settings->>language", filters.language);
  if (filters.tier) query = query.eq("settings->>tier", filters.tier);
  const since = createdSince(filters.date, now);
  if (since) query = query.gte("created_at", since);
  if (filters.q) {
    const byName = `name.ilike.${filterValue(likePattern(filters.q))}`;
    query = hookMatches.length
      ? query.or(`${byName},id.in.(${hookMatches.join(",")})`)
      : query.ilike("name", likePattern(filters.q));
  }
  query =
    filters.sort === "name"
      ? query.order("name").order("created_at", { ascending: false })
      : query.order("created_at", { ascending: filters.sort === "oldest" });

  const { data, error } = await query.limit(filters.show + 1);
  if (error) throw new Error(`Couldn't load the ads: ${error.message}`);

  const ads = data.slice(0, filters.show).map((project): LibraryAd => {
    const variants = [...project.ad_variants].sort((a, b) =>
      a.kind === "original"
        ? -1
        : b.kind === "original"
          ? 1
          : a.created_at.localeCompare(b.created_at),
    );
    const main = variants[0];
    const outputs = (main?.outputs ?? {}) as Record<string, string>;
    return {
      id: project.id,
      name: project.name,
      createdAt: project.created_at,
      productName: project.products?.name ?? null,
      language: project.language,
      tier: project.tier,
      state: adState(variants.map((variant) => variant.status)),
      ready: variants.filter((variant) => variant.status === "ready").length,
      total: variants.length,
      poster: publicUrlOrNull(main?.thumbnail_key),
      preview:
        main?.status === "ready"
          ? publicUrlOrNull(outputs["9:16"] ?? Object.values(outputs)[0])
          : null,
      shared: Boolean(project.share_id),
    };
  });
  return { ads, more: data.length > filters.show };
}
