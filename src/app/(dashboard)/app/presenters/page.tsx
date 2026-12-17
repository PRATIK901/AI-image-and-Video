import { UsersRoundIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { appTitle } from "@config/app";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { CardGridSkeleton } from "@/components/dashboard/skeletons";
import { Badge } from "@/components/ui/badge";
import { getAppContext, listPresenters } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("presenters") };

async function PresenterGrid() {
  await getAppContext();
  const presenters = await listPresenters();
  if (presenters.length === 0) {
    return (
      <EmptyState
        icon={UsersRoundIcon}
        title="The presenter library is on its way"
        description="AI-generated Indian presenters who speak English, Hindi and Hinglish will appear here. Every presenter is an AI face — never a real person without consent."
      />
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {presenters.map((presenter) => (
        <article
          key={presenter.id}
          className="overflow-hidden rounded-2xl border border-border bg-surface"
        >
          <div className="relative grid aspect-[3/4] place-items-center bg-surface-elevated">
            <UsersRoundIcon aria-hidden className="size-8 text-muted-foreground" />
            <Badge variant="secondary" className="absolute top-2 right-2">
              AI
            </Badge>
          </div>
          <div className="p-3">
            <h2 className="font-medium">{presenter.name}</h2>
            <p className="text-xs text-muted-foreground capitalize">
              {presenter.languages.join(", ")}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function PresentersPage() {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("presenters")}
        description="AI presenters for your ads. All of them are AI-generated."
      />
      <Suspense fallback={<CardGridSkeleton count={8} tall />}>
        <PresenterGrid />
      </Suspense>
    </PageContainer>
  );
}
