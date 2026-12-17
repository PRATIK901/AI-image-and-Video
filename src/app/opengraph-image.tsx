import { siteConfig } from "@config/site";
import { ogContentType, ogSize, renderOgImage } from "@/lib/og-image";

// Default share image for every page that doesn't have its own (generated at build time).
export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return renderOgImage({
    eyebrow: "AI UGC video ads",
    title: siteConfig.tagline,
    subtitle: siteConfig.description,
  });
}
