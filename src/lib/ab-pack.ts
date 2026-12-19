import { adFormats } from "@config/ad-style";

// "Download A/B pack" (/app/ads/<id>): every finished ad of a project in every format, named
// so they sort and read well in Meta Ads Manager, plus a CSV listing each file's hook.
// Pure (names + CSV); the ZIP is streamed by src/app/api/ads/[adId]/ab-pack/route.ts.
//
//   glow-serum_hook1_9x16.mp4    hook1 = main ad, hook2… = hook variations (page order)
//   glow-serum_hook1-hindi_9x16.mp4   a translation of hook 1
//   glow-serum_ab-pack.csv       file name, ad name, hook, hook text, format, placement…

export type PackVariant = {
  /** 1 = main ad, then the hook variations in the order the page shows them. */
  hookNumber: number;
  /** A translation's language name ("Hindi"), else null. */
  translation?: string | null;
  hookText: string;
  language: string;
  durationSeconds: number | null;
  /** Finished files: format ("9:16") → R2 key (ad_variants.outputs). */
  outputs: Record<string, string>;
};

export type PackFile = {
  name: string;
  key: string;
  hookNumber: number;
  translation: string | null;
  hookText: string;
  format: string;
  language: string;
  durationSeconds: number | null;
};

/** "Glow Serum 30ml!" → "glow-serum-30ml" (letters a–z, digits, dashes; "ad" if none). */
export function fileSlug(text: string) {
  const slug = text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
  return slug || "ad";
}

/** Where the browser downloads a project's A/B pack. */
export const abPackHref = (projectId: string) => `/api/ads/${projectId}/ab-pack`;

/** Where the browser downloads one video of an ad, in one format. */
export const videoDownloadHref = (projectId: string, variantId: string, format: string) =>
  `/api/ads/${projectId}/download?${new URLSearchParams({ variant: variantId, format })}`;

/** "9:16" → "9x16" */
export const formatTag = (format: string) => format.replace(":", "x");

export const packName = (product: string) => `${fileSlug(product)}_ab-pack.zip`;
export const packCsvName = (product: string) => `${fileSlug(product)}_ab-pack.csv`;

/** Every finished video of the ads, in format order (9:16, 4:5, 1:1) per hook. */
export function packFiles(product: string, variants: PackVariant[]): PackFile[] {
  const slug = fileSlug(product);
  return variants.flatMap((variant) =>
    adFormats.flatMap(({ id: format }) => {
      const key = variant.outputs[format];
      if (typeof key !== "string" || !key) return [];
      const translation = variant.translation ?? null;
      const hook = `hook${variant.hookNumber}${translation ? `-${fileSlug(translation)}` : ""}`;
      return [
        {
          name: `${slug}_${hook}_${formatTag(format)}.mp4`,
          key,
          hookNumber: variant.hookNumber,
          translation,
          hookText: variant.hookText,
          format,
          language: variant.language,
          durationSeconds: variant.durationSeconds,
        },
      ];
    }),
  );
}

/** One CSV cell: quoted, and never read as a spreadsheet formula. */
function cell(value: string | number | null) {
  let text = value === null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * The pack's CSV: one row per video, for naming the ads and pasting the hook in Ads Manager.
 * Starts with a byte-order mark so Excel reads Hindi text correctly.
 */
export function packCsv(product: string, files: PackFile[]) {
  const header = [
    "File name",
    "Ad name",
    "Hook",
    "Hook text",
    "Format",
    "Placement",
    "Language",
    "Length (s)",
    "AI-generated",
  ];
  const rows = files.map((file) => [
    file.name,
    `${product} - Hook ${file.hookNumber}${file.translation ? ` ${file.translation}` : ""} - ${file.format}`,
    file.hookNumber,
    file.hookText,
    file.format,
    adFormats.find((format) => format.id === file.format)?.hint ?? "",
    file.language,
    file.durationSeconds === null ? null : Math.round(file.durationSeconds * 10) / 10,
    "yes",
  ]);
  return `﻿${[header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}
