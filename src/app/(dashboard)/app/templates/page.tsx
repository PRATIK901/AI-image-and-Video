import { FlameIcon } from "lucide-react";
import type { Metadata } from "next";
import { appTitle } from "@config/app";
import { adTemplates } from "@config/templates";
import { PageContainer, PageHeader, SectionHeading } from "@/components/dashboard/page-header";
import { TemplatesSkeleton } from "@/components/dashboard/skeletons";
import { Reveal } from "@/components/motion/page-transition";
import { TemplateGrid } from "@/components/templates/template-grid";
import { indiaToday, seasonInfo, trendingTemplates } from "@/lib/templates";
import { getAppContext } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("templates") };

async function Templates() {
  // after reading the session, so "today" is worked out per request
  await getAppContext();
  const today = indiaToday(new Date());
  const trending = trendingTemplates(today);
  const all = adTemplates.map((template) => ({ template, season: seasonInfo(template, today) }));

  return (
    <div className="space-y-10">
      {trending.length > 0 && (
        <section aria-labelledby="trending-title" className="space-y-3">
          <SectionHeading id="trending-title">
            <FlameIcon aria-hidden className="size-5 text-brand-violet" />
            Trending now
          </SectionHeading>
          <TemplateGrid items={trending} />
        </section>
      )}
      <section aria-labelledby="all-title" className="space-y-3">
        <SectionHeading id="all-title">All templates</SectionHeading>
        <TemplateGrid items={all} filters />
      </section>
    </div>
  );
}

// /app/templates — ready-made ad recipes (config/templates.ts). "Use template" opens the
// create-ad wizard with the hook styles, tone, music, captions and end card filled in.
export default function TemplatesPage() {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("templates")}
        description="Ready-made ad recipes for festivals, offers and content styles. Pick one: the wizard fills in the hooks, tone, music, captions and end card — you can change anything."
      />
      <Reveal fallback={<TemplatesSkeleton />}>
        <Templates />
      </Reveal>
    </PageContainer>
  );
}
