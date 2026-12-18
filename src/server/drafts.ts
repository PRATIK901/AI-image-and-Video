import "server-only";

import type { AdDraft } from "@/lib/ad-draft";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Create-ad drafts: ad_projects rows with status "draft" whose `settings` hold the wizard's
// choices (src/lib/ad-draft.ts). Written with the user's own client, so Row Level Security
// keeps every draft inside the user's workspace. Only drafts can be changed or deleted here;
// a started ad is changed only by the orchestrator (src/server/orchestrator.ts).

type DraftFields = { name: string; settings: AdDraft };

/** Saves a new draft; returns its id. */
export async function insertDraft(workspaceId: string, userId: string, fields: DraftFields) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("ad_projects")
    .insert({
      workspace_id: workspaceId,
      created_by: userId,
      status: "draft",
      name: fields.name,
      settings: fields.settings,
      template: fields.settings.template,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Couldn't save the draft: ${error.message}`);
  return data.id;
}

/** Saves an existing draft. False when it is no longer a draft (sent off, or deleted). */
export async function updateDraft(workspaceId: string, projectId: string, fields: DraftFields) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("ad_projects")
    .update({ name: fields.name, settings: fields.settings, template: fields.settings.template })
    .eq("id", projectId)
    .eq("workspace_id", workspaceId)
    .eq("status", "draft")
    .select("id");
  if (error) throw new Error(`Couldn't save the draft: ${error.message}`);
  return data.length > 0;
}

export async function deleteDraftRow(workspaceId: string, projectId: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("ad_projects")
    .delete()
    .eq("id", projectId)
    .eq("workspace_id", workspaceId)
    .eq("status", "draft");
  if (error) throw new Error(`Couldn't delete the draft: ${error.message}`);
}

/** Name of one of the workspace's products, or null. */
export async function getProductName(workspaceId: string, productId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("products")
    .select("name")
    .eq("id", productId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  return data?.name ?? null;
}

/** How many photos a product has (B-roll animates them). */
export async function countProductPhotos(workspaceId: string, productId: string) {
  const supabase = await createSupabaseServerClient();
  const { count } = await supabase
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId)
    .eq("workspace_id", workspaceId);
  return count ?? 0;
}

/** An enabled presenter (Row Level Security hides the others) with its languages, or null. */
export async function getAdPresenter(presenterId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("presenters")
    .select("id, name, languages")
    .eq("id", presenterId)
    .maybeSingle();
  return data;
}

/** An enabled voice with its language, or null. */
export async function getAdVoice(voiceId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("voices")
    .select("id, name, language")
    .eq("id", voiceId)
    .maybeSingle();
  return data;
}
