import "server-only";

import { randomBytes } from "node:crypto";
import { siteConfig } from "@config/site";
import { readAdDraft } from "@/lib/ad-draft";
import { deletePrefix } from "@/lib/r2";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { storageKeys } from "@/lib/uploads";
import { insertDraft } from "@/server/drafts";

// A started ad as a whole (/app/ads/<id>): share link, rename, duplicate, delete.
// Share / rename / duplicate run as the signed-in user (Row Level Security keeps them to their
// workspace). Delete uses the admin client: it also has to find every file of the ad's jobs.
// Making the ad itself (jobs, credits) stays in src/server/orchestrator.ts.

export type AdActionErrorCode = "NOT_FOUND" | "BUSY" | "INVALID";

export class AdActionError extends Error {
  constructor(
    readonly code: AdActionErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AdActionError";
  }
}

/** Letters in an ad's name (the database allows 1–120). */
export const AD_NAME_MAX = 120;

const NOT_FOUND = () => new AdActionError("NOT_FOUND", "This ad doesn't exist.");

/** The public view-only page of a shared ad. */
export const shareUrl = (shareId: string) => new URL(`/v/${shareId}`, siteConfig.url).toString();

/** A new share id: 16 random bytes, base64url (22 letters), unguessable. */
export const newShareId = () => randomBytes(16).toString("base64url");

/** Turns sharing on (keeping an existing link) and returns the public address. */
export async function shareAd(workspaceId: string, projectId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: project } = await supabase
    .from("ad_projects")
    .select("id, share_id")
    .eq("id", projectId)
    .eq("workspace_id", workspaceId)
    .neq("status", "draft")
    .maybeSingle();
  if (!project) throw NOT_FOUND();
  if (project.share_id) return shareUrl(project.share_id);

  const shareId = newShareId();
  const { data, error } = await supabase
    .from("ad_projects")
    .update({ share_id: shareId })
    .eq("id", projectId)
    .eq("workspace_id", workspaceId)
    // two clicks at once: the second finds the link already made
    .is("share_id", null)
    .select("share_id");
  if (error) throw new Error(`Couldn't share the ad: ${error.message}`);
  if (data.length === 0) return shareAd(workspaceId, projectId);
  return shareUrl(shareId);
}

/** Turns the share link off: the old address stops working (sharing again makes a new one). */
export async function stopSharingAd(workspaceId: string, projectId: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("ad_projects")
    .update({ share_id: null })
    .eq("id", projectId)
    .eq("workspace_id", workspaceId);
  if (error) throw new Error(`Couldn't stop sharing: ${error.message}`);
}

export async function renameAd(workspaceId: string, projectId: string, name: string) {
  const clean = name.trim().replace(/\s+/g, " ");
  if (!clean || clean.length > AD_NAME_MAX) {
    throw new AdActionError("INVALID", `Use 1 to ${AD_NAME_MAX} letters.`);
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("ad_projects")
    .update({ name: clean })
    .eq("id", projectId)
    .eq("workspace_id", workspaceId)
    .neq("status", "draft")
    .select("id");
  if (error) throw new Error(`Couldn't rename the ad: ${error.message}`);
  if (data.length === 0) throw NOT_FOUND();
  return clean;
}

/** "Copy of Glow serum ad", kept within the name limit. */
export const copyName = (name: string) => `Copy of ${name}`.slice(0, AD_NAME_MAX).trim();

/**
 * A new draft with the ad's choices (product, script, presenter, voice, style…), opened at
 * the wizard's first step so every choice can be changed. Returns the draft's id.
 */
export async function duplicateAd(workspaceId: string, userId: string, projectId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: project } = await supabase
    .from("ad_projects")
    .select("name, settings")
    .eq("id", projectId)
    .eq("workspace_id", workspaceId)
    .neq("status", "draft")
    .maybeSingle();
  if (!project) throw NOT_FOUND();
  return insertDraft(workspaceId, userId, {
    name: copyName(project.name),
    settings: { ...readAdDraft(project.settings), step: 1 },
  });
}

const WORKING = ["queued", "generating", "rendering"];

/**
 * Deletes an ad: its database rows (ads, render tasks; the jobs stay for the credit history
 * with their ad link cleared) and every file in R2 (videos, posters, voice-overs, presenter
 * and B-roll clips). Refused while any part is still being made. Returns the files deleted.
 */
export async function deleteAd(workspaceId: string, projectId: string) {
  const db = createSupabaseAdminClient();
  const [{ data: project }, { data: variants }, { data: jobs }] = await Promise.all([
    db
      .from("ad_projects")
      .select("id")
      .eq("id", projectId)
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
    db
      .from("ad_variants")
      .select("id, status")
      .eq("project_id", projectId)
      .eq("workspace_id", workspaceId),
    db
      .from("jobs")
      .select("id, status")
      .eq("ad_project_id", projectId)
      .eq("workspace_id", workspaceId),
  ]);
  if (!project) throw NOT_FOUND();
  const busy =
    (variants ?? []).some((variant) => WORKING.includes(variant.status)) ||
    (jobs ?? []).some((job) => job.status === "queued" || job.status === "running");
  if (busy) {
    throw new AdActionError(
      "BUSY",
      "Part of this ad is still being made. Delete it once it has finished.",
    );
  }

  const { error } = await db
    .from("ad_projects")
    .delete()
    .eq("id", projectId)
    .eq("workspace_id", workspaceId);
  if (error) throw new Error(`Couldn't delete the ad: ${error.message}`);

  // The rows are gone first (the ad disappears at once); then its folders in R2. A file that
  // can't be deleted now is only logged: it is no longer linked from anywhere.
  const folders = [
    ...(variants ?? []).map((variant) => storageKeys.render(workspaceId, variant.id, "")),
    ...(jobs ?? []).map((job) => storageKeys.jobOutput(workspaceId, job.id, "")),
  ];
  let files = 0;
  for (const folder of folders) {
    try {
      files += await deletePrefix(folder);
    } catch (cause) {
      console.error(`Ad ${projectId}: couldn't delete the files in ${folder}`, cause);
    }
  }
  return { files };
}
