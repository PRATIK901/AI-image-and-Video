"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { brandKitHref } from "@config/app";
import { brandKitDefaults, MAX_BRAND_KITS } from "@config/brand-kit";
import { deleteObject, getObjectInfo } from "@/lib/r2";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkUploadFile, isUploadKeyOf, type UploadedFile } from "@/lib/uploads";
import { brandKitSchema, type BrandKitInput } from "@/lib/validation/brand-kit";
import { getAppContext } from "@/server/dashboard";

// Brand kits of the current workspace. Row Level Security already limits kits to the user's
// workspaces; every action also checks the kit is in the workspace they are working in.

type ActionResult = { error: string } | void;

/** light = logo for light backgrounds (logo_key), dark = for dark backgrounds (logo_dark_key). */
export type LogoVariant = "light" | "dark";
const logoColumns = { light: "logo_key", dark: "logo_dark_key" } as const;
const logoUpdate = (variant: LogoVariant, key: string | null) =>
  variant === "light" ? { logo_key: key } : { logo_dark_key: key };

const NOT_FOUND = "This brand kit doesn't exist any more. Please reload the page.";

/** The kit (if it is in the current workspace), plus the workspace and a database client. */
async function findKit(kitId: string) {
  const id = z.uuid().safeParse(kitId);
  if (!id.success) return null;
  const { workspace } = await getAppContext();
  const supabase = await createSupabaseServerClient();
  const { data: kit } = await supabase
    .from("brand_kits")
    .select("id, is_default, logo_key, logo_dark_key")
    .eq("id", id.data)
    .eq("workspace_id", workspace.id)
    .maybeSingle();
  return kit ? { kit, workspace, supabase } : null;
}

/** Files we no longer use. A failure only leaves a stray file behind, so it is just logged. */
async function deleteFiles(keys: (string | null)[]) {
  for (const key of keys) {
    if (key) await deleteObject(key).catch((cause) => console.error("Logo not deleted:", cause));
  }
}

/**
 * Makes a new kit with the default settings; `href` opens it in the editor. The first kit
 * becomes the default.
 */
export async function createBrandKit(): Promise<{ href: string } | { error: string }> {
  const { workspace } = await getAppContext();
  const supabase = await createSupabaseServerClient();
  const { count } = await supabase
    .from("brand_kits")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspace.id);
  const existing = count ?? 0;
  if (existing >= MAX_BRAND_KITS) {
    return { error: `You can have up to ${MAX_BRAND_KITS} brand kits in a workspace.` };
  }

  const defaults = brandKitDefaults;
  const { data, error } = await supabase
    .from("brand_kits")
    .insert({
      workspace_id: workspace.id,
      name:
        existing === 0 ? workspace.name.slice(0, 80) || defaults.name : `Brand kit ${existing + 1}`,
      is_default: existing === 0,
      primary_color: defaults.primaryColor,
      secondary_color: defaults.secondaryColor,
      accent_color: defaults.accentColor,
      font: defaults.font,
      tone_of_voice: defaults.tone,
      cta_text: defaults.ctaText,
      end_card_style: defaults.endCardStyle,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("Brand kit not created:", error?.message);
    return { error: "Couldn't create the brand kit. Please try again." };
  }
  return { href: brandKitHref(data.id) };
}

/** Saves everything in the editor except the logos (those save on upload). */
export async function saveBrandKit(kitId: string, input: BrandKitInput): Promise<ActionResult> {
  const parsed = brandKitSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const found = await findKit(kitId);
  if (!found) return { error: NOT_FOUND };

  const values = parsed.data;
  const { error } = await found.supabase
    .from("brand_kits")
    .update({
      name: values.name,
      primary_color: values.primaryColor,
      secondary_color: values.secondaryColor,
      accent_color: values.accentColor,
      font: values.font,
      tone_of_voice: values.tone,
      cta_text: values.ctaText,
      end_card_style: values.endCardStyle,
      website_url: values.website,
      instagram_handle: values.instagram,
    })
    .eq("id", found.kit.id);
  if (error) {
    console.error("Brand kit not saved:", error.message);
    return { error: "Couldn't save the brand kit. Please try again." };
  }
  refresh();
}

/**
 * Saves an uploaded logo on a kit (last step of an upload; bind kitId and variant first).
 * The key comes from the browser, so it is checked to be this workspace's logo, and the stored
 * file itself is checked (type, size) before it is used. The old logo file is deleted.
 */
export async function saveKitLogo(
  kitId: string,
  variant: LogoVariant,
  file: UploadedFile,
): Promise<ActionResult> {
  if (!(variant in logoColumns)) return { error: "Unknown logo type." };
  const found = await findKit(kitId);
  if (!found) return { error: NOT_FOUND };
  const { kit, workspace, supabase } = found;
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
    await deleteFiles([file.key]);
    return { error: problem };
  }

  const oldKey = kit[logoColumns[variant]];
  const { error } = await supabase
    .from("brand_kits")
    .update(logoUpdate(variant, file.key))
    .eq("id", kit.id);
  if (error) return { error: "Couldn't save the logo. Please try again." };

  if (oldKey !== file.key) await deleteFiles([oldKey]);
  refresh();
}

/** Takes a logo off the kit and deletes its file. */
export async function removeKitLogo(kitId: string, variant: LogoVariant): Promise<ActionResult> {
  if (!(variant in logoColumns)) return { error: "Unknown logo type." };
  const found = await findKit(kitId);
  if (!found) return { error: NOT_FOUND };
  const oldKey = found.kit[logoColumns[variant]];
  const { error } = await found.supabase
    .from("brand_kits")
    .update(logoUpdate(variant, null))
    .eq("id", found.kit.id);
  if (error) return { error: "Couldn't remove the logo. Please try again." };
  await deleteFiles([oldKey]);
  refresh();
}

/** The kit new ads use unless another one is picked. */
export async function setDefaultBrandKit(kitId: string): Promise<ActionResult> {
  const found = await findKit(kitId);
  if (!found) return { error: NOT_FOUND };
  const { error } = await found.supabase.rpc("set_default_brand_kit", { p_kit_id: found.kit.id });
  if (error) return { error: "Couldn't change the default brand kit. Please try again." };
  refresh();
}

/**
 * Deletes a kit and its logo files. Ads made with it keep their files (the link is cleared).
 * If it was the default, the oldest remaining kit becomes the default.
 */
export async function deleteBrandKit(kitId: string): Promise<{ ok: true } | { error: string }> {
  const found = await findKit(kitId);
  if (!found) return { error: NOT_FOUND };
  const { kit, workspace, supabase } = found;

  const { error } = await supabase.from("brand_kits").delete().eq("id", kit.id);
  if (error) return { error: "Couldn't delete the brand kit. Please try again." };
  await deleteFiles([kit.logo_key, kit.logo_dark_key]);

  if (kit.is_default) {
    const { data: next } = await supabase
      .from("brand_kits")
      .select("id")
      .eq("workspace_id", workspace.id)
      .order("created_at")
      .limit(1)
      .maybeSingle();
    if (next) await supabase.rpc("set_default_brand_kit", { p_kit_id: next.id });
  }
  return { ok: true };
}
