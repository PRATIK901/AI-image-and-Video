import { notFound } from "next/navigation";
import { getUseCase } from "@config/use-cases";
import { siteConfig, useCaseSlugs } from "@config/site";
import { ogContentType, ogSize, renderOgImage } from "@/lib/og-image";

// Share image for each use-case page, with its own headline (generated at build time).
export const alt = `${siteConfig.name} use case`;
export const size = ogSize;
export const contentType = ogContentType;

export function generateStaticParams() {
  return useCaseSlugs.map((slug) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const useCase = getUseCase(slug);
  if (!useCase) notFound();
  return renderOgImage({ eyebrow: useCase.eyebrow, title: useCase.headline });
}
