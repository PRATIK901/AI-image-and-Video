"use server";

import { refresh } from "next/cache";
import { deleteObject, getObjectInfo } from "@/lib/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkUploadFile, isUploadKeyOf, type UploadedFile } from "@/lib/uploads";
import { getAppContext } from "@/server/dashboard";

/**
 * Saves an uploaded logo on the workspace's default brand kit (made if there is none yet).
 * Step 3 of an upload: the key comes from the browser, so it is checked to be this
 * workspace's logo, and the stored file itself is checked (type, size) before it is used.
 */
export async function saveBrandLogo(file: UploadedFile): Promise<{ error: string } | void> {
  const { workspace } = await getAppContext();
  if (file.kind !== "logo" || !isUploadKeyOf(file.key, workspace.id, "logo")) {
    return { error: "This upload doesn't belong to your workspace." };
  }

  const stored = await getObjectInfo(file.key).catch((cause: unknown) => {
    console.error("Logo check failed:", cause);
    return "unavailable" as const;
  });
  if (stored === "unavailable") {
    return { error: "File storage isn't available right now. Please try again later." };
  }
  if (!stored) return { error: "The upload didn't arrive. Please try again." };
  const problem = checkUploadFile("logo", { type: stored.contentType ?? "", size: stored.size });
  if (problem) {
    await deleteObject(file.key);
    return { error: problem };
  }

  // Row Level Security: only members of this workspace can read or change its brand kits.
  const supabase = await createSupabaseServerClient();
  const { data: kit } = await supabase
    .from("brand_kits")
    .select("id, logo_key")
    .eq("workspace_id", workspace.id)
    .eq("is_default", true)
    .maybeSingle();

  const { error } = kit
    ? await supabase.from("brand_kits").update({ logo_key: file.key }).eq("id", kit.id)
    : await supabase.from("brand_kits").insert({
        workspace_id: workspace.id,
        name: workspace.name.slice(0, 80) || "My brand",
        is_default: true,
        logo_key: file.key,
      });
  if (error) return { error: "Couldn't save the logo. Please try again." };

  // The old logo isn't used any more.
  if (kit?.logo_key && kit.logo_key !== file.key) {
    await deleteObject(kit.logo_key).catch((cause) =>
      console.error("Old logo not deleted:", cause),
    );
  }
  refresh();
}
