"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/account";
import { getAppContext } from "@/server/dashboard";
import { searchWorkspace, type WorkspaceMatches } from "@/server/search";

/**
 * Makes another workspace the current one (profiles.default_workspace_id). Row Level Security
 * only allows workspaces the user is a member of. Then the current page reloads its data.
 */
export async function switchWorkspace(workspaceId: string): Promise<{ error: string } | void> {
  const id = z.uuid().safeParse(workspaceId);
  const user = await getCurrentUser();
  if (!id.success || !user) return { error: "Couldn't switch workspace." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({ default_workspace_id: id.data })
    .eq("id", user.id);
  if (error) return { error: "Couldn't switch workspace." };
  refresh();
}

/** Ads, drafts and products whose name fits (the command palette). Nothing found on a problem. */
export async function searchApp(query: string): Promise<WorkspaceMatches> {
  const text = z.string().max(200).safeParse(query);
  if (!text.success) return { ads: [], products: [] };
  const { workspace } = await getAppContext();
  return searchWorkspace(workspace.id, text.data);
}
