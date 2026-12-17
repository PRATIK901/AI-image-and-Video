import { SparklesIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { appTitle } from "@config/app";
import { festivalTemplates } from "@config/templates";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FestivalCard } from "@/components/dashboard/festival-card";
import { PasteLinkBox } from "@/components/dashboard/home/paste-link-box";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { PanelSkeleton } from "@/components/dashboard/skeletons";
import { normalizeProductUrl } from "@/lib/product-url";

export const metadata: Metadata = { title: appTitle("create") };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Reads ?url= and ?template= (from the home page, templates or sign-up). Inside <Suspense>.
async function CreateContent({
  searchParams,
}: {
  searchParams: PageProps<"/app/create">["searchParams"];
}) {
  const params = await searchParams;
  const url = normalizeProductUrl(first(params.url) ?? "") ?? "";
  const template = festivalTemplates.find((item) => item.id === first(params.template));
  return (
    <div className="space-y-8">
      <PasteLinkBox initialUrl={url} />
      {template && (
        <div className="max-w-sm">
          <p className="mb-2 text-sm font-medium">Template</p>
          <FestivalCard template={template} />
        </div>
      )}
      <EmptyState
        icon={SparklesIcon}
        title="The ad studio opens in the next update"
        description="Soon you'll pick a presenter, language (English, Hindi, Hinglish) and hook style here, then get 15–30 second vertical ads with captions and variations."
      />
    </div>
  );
}

export default function CreateAdPage({ searchParams }: PageProps<"/app/create">) {
  return (
    <PageContainer>
      <PageHeader
        title="Create an ad"
        description="Start from a product link — we'll read the name, price and photos."
      />
      <Suspense fallback={<PanelSkeleton className="h-64" />}>
        <CreateContent searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
