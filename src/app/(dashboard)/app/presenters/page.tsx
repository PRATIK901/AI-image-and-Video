import { UsersRoundIcon } from "lucide-react";
import type { Metadata } from "next";
import { appTitle } from "@config/app";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { PresentersSkeleton } from "@/components/dashboard/skeletons";
import { Reveal } from "@/components/motion/page-transition";
import { CustomPresenterCard } from "@/components/presenters/custom-presenter-card";
import { PresenterBrowser } from "@/components/presenters/presenter-browser";
import { publicUrlOrNull } from "@/lib/r2";
import { getAppContext, listFavoritePresenterIds, listPresenters } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("presenters") };

async function PresenterLibrary() {
  const { user } = await getAppContext();
  const [presenters, favorites] = await Promise.all([
    listPresenters(),
    listFavoritePresenterIds(user.id),
  ]);
  if (presenters.length === 0) {
    return (
      <EmptyState
        icon={UsersRoundIcon}
        title="The presenter library is on its way"
        description="AI-generated Indian and global presenters who suit English, Hindi and Hinglish ads will appear here. Every presenter is an AI face, never a real person."
      />
    );
  }
  return (
    <PresenterBrowser
      presenters={presenters.map((presenter) => ({
        id: presenter.id,
        name: presenter.name,
        gender: presenter.gender,
        ageRange: presenter.age_range,
        region: presenter.region,
        ethnicity: presenter.ethnicity,
        setting: presenter.setting,
        vibe: presenter.vibe,
        languages: presenter.languages,
        imageUrl: publicUrlOrNull(presenter.preview_image_key),
        videoUrl: publicUrlOrNull(presenter.preview_video_key),
      }))}
      initialFavorites={favorites}
    />
  );
}

export default function PresentersPage() {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("presenters")}
        description="AI presenters for your ads, all AI-generated. Hover (or tap ▶) to see them move; ♥ your favourites."
      />
      <div className="mb-6">
        <CustomPresenterCard />
      </div>
      <Reveal fallback={<PresentersSkeleton />}>
        <PresenterLibrary />
      </Reveal>
    </PageContainer>
  );
}
