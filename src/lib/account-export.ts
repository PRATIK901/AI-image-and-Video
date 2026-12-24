import { fileSlug, packFiles, type PackVariant } from "@/lib/ab-pack";
import { orderVersions } from "@/lib/versions";

// "Download my data" (/api/account/export): which stored files go into the ZIP and under which
// names. Pure (tested in account-export.test.ts); the server collects the rows
// (src/server/account-export.ts). Only files inside the person's own workspace folders are
// included, never shared files (presenters, music).

export type ExportVariant = {
  id: string;
  project_id: string;
  kind: "original" | "hook" | "translation";
  parent_variant_id: string | null;
  hook_text: string | null;
  language: string;
  status: string;
  outputs: unknown;
  duration_seconds: number | null;
  created_at: string;
};

export type ExportInput = {
  workspaceIds: string[];
  projects: { id: string; name: string }[];
  variants: ExportVariant[];
  products: { id: string; name: string }[];
  productImages: { product_id: string; storage_key: string; sort_order: number }[];
  brandKits: { id: string; name: string; logo_key: string | null; logo_dark_key: string | null }[];
  studioImages: {
    id: string;
    kind: string;
    status: string;
    storage_key: string | null;
    created_at: string;
  }[];
};

export type ExportFile = { name: string; key: string };

const short = (id: string) => id.slice(0, 8);
const extension = (key: string) => key.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase() ?? "bin";

/** Every file to put in the ZIP, with readable, unique names (folders by kind). */
export function exportFiles(input: ExportInput): ExportFile[] {
  const ours = (key: string | null | undefined): key is string =>
    typeof key === "string" &&
    !key.includes("..") &&
    input.workspaceIds.some((id) => key.startsWith(`workspaces/${id}/`));
  const files: ExportFile[] = [];

  // finished ads, named like the A/B pack, one folder per ad
  for (const project of input.projects) {
    const folder = `ads/${fileSlug(project.name)}-${short(project.id)}`;
    const rows = input.variants.filter((variant) => variant.project_id === project.id);
    for (const { variant, hookNumber, translation } of orderVersions(rows)) {
      if (variant.status !== "ready") continue;
      const pack: PackVariant = {
        hookNumber,
        translation,
        hookText: variant.hook_text ?? "",
        language: variant.language,
        durationSeconds: variant.duration_seconds,
        outputs: (variant.outputs ?? {}) as Record<string, string>,
      };
      for (const file of packFiles(project.name, [pack])) {
        if (ours(file.key)) files.push({ name: `${folder}/${file.name}`, key: file.key });
      }
    }
  }

  for (const product of input.products) {
    const folder = `products/${fileSlug(product.name)}-${short(product.id)}`;
    input.productImages
      .filter((image) => image.product_id === product.id && ours(image.storage_key))
      .sort((a, b) => a.sort_order - b.sort_order)
      .forEach((image, index) => {
        files.push({
          name: `${folder}/photo-${index + 1}.${extension(image.storage_key)}`,
          key: image.storage_key,
        });
      });
  }

  for (const kit of input.brandKits) {
    const folder = `brand-kits/${fileSlug(kit.name)}-${short(kit.id)}`;
    if (ours(kit.logo_key)) {
      files.push({ name: `${folder}/logo.${extension(kit.logo_key)}`, key: kit.logo_key });
    }
    if (ours(kit.logo_dark_key)) {
      files.push({
        name: `${folder}/logo-dark.${extension(kit.logo_dark_key)}`,
        key: kit.logo_dark_key,
      });
    }
  }

  for (const image of input.studioImages) {
    if (image.status !== "ready" || !ours(image.storage_key)) continue;
    const day = image.created_at.slice(0, 10);
    files.push({
      name: `images/${fileSlug(image.kind)}-${day}-${short(image.id)}.${extension(image.storage_key)}`,
      key: image.storage_key,
    });
  }
  return files;
}
