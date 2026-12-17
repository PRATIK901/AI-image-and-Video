"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/account";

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
