import type { Metadata } from "next";
import { appTitle } from "@config/app";
import { festivalTemplates } from "@config/templates";
import { FestivalCard } from "@/components/dashboard/festival-card";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";

export const metadata: Metadata = { title: appTitle("templates") };

export default function TemplatesPage() {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("templates")}
        description="Indian festival and sale-season ideas. Pick one to start an ad with its mood and hooks."
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {festivalTemplates.map((template) => (
          <FestivalCard key={template.id} template={template} />
        ))}
      </div>
    </PageContainer>
  );
}
