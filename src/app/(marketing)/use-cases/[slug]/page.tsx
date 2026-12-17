import { Suspense } from "react";
import { useCaseSlugs } from "@config/site";
import { getUseCase } from "@config/use-cases";
import { UseCaseContent } from "@/components/marketing/use-case-content";
import { UseCaseSkeleton } from "@/components/marketing/use-case-skeleton";
import { pageMetadata } from "@/lib/seo";

// SEO landing pages /use-cases/<slug>. Content: config/use-cases.ts. All pages are built
// ahead of time; unknown slugs show the 404 page.
export function generateStaticParams() {
  return useCaseSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/use-cases/[slug]">) {
  const { slug } = await params;
  const useCase = getUseCase(slug);
  if (!useCase) return {};
  return pageMetadata({
    title: useCase.seoTitle,
    description: useCase.seoDescription,
    path: `/use-cases/${slug}`,
    ownImage: true,
  });
}

export default function UseCasePage({ params }: PageProps<"/use-cases/[slug]">) {
  return (
    <div className="relative isolate overflow-hidden">
      {/* The slug is read inside this boundary (instant navigation, see UseCaseContent). */}
      <Suspense fallback={<UseCaseSkeleton />}>
        <UseCaseContent params={params} />
      </Suspense>
    </div>
  );
}
