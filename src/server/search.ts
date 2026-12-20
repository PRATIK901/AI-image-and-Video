import "server-only";

import { paletteSearch } from "@config/commands";
import { likePattern } from "@/lib/ad-library";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// The command palette's search (Ctrl / Cmd + K): ads, drafts and products of the workspace by
// name. Read as the signed-in user, so Row Level Security keeps it to their workspace.

export type WorkspaceMatches = {
  ads: { id: string; name: string; draft: boolean }[];
  products: { id: string; name: string; brand: string | null }[];
};

export async function searchWorkspace(
  workspaceId: string,
  query: string,
): Promise<WorkspaceMatches> {
  const text = query.trim().replace(/\s+/g, " ").slice(0, paletteSearch.maxChars);
  if (text.length < paletteSearch.minChars) return { ads: [], products: [] };
  const supabase = await createSupabaseServerClient();
  const [ads, products] = await Promise.all([
    supabase
      .from("ad_projects")
      .select("id, name, status")
      .eq("workspace_id", workspaceId)
      .ilike("name", likePattern(text))
      .order("updated_at", { ascending: false })
      .limit(paletteSearch.perKind),
    supabase
      .from("products")
      .select("id, name, brand")
      .eq("workspace_id", workspaceId)
      .ilike("name", likePattern(text))
      .order("created_at", { ascending: false })
      .limit(paletteSearch.perKind),
  ]);
  return {
    ads: (ads.data ?? []).map((ad) => ({
      id: ad.id,
      name: ad.name,
      draft: ad.status === "draft",
    })),
    products: products.data ?? [],
  };
}
