import { ArrowLeftIcon, SparklesIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { adFormats, captionStyles, musicMoods } from "@config/ad-style";
import { appHref, appTitle, createAdHref } from "@config/app";
import { labelOf } from "@config/labels";
import { languageById } from "@config/scripts";
import { AdStatus } from "@/components/ads/ad-status";
import { PageContainer } from "@/components/dashboard/page-header";
import { CardGridSkeleton } from "@/components/dashboard/skeletons";
import { Button } from "@/components/ui/button";
import { readAdDraft } from "@/lib/ad-draft";
import {
  getAdProject,
  getAppContext,
  listProjectProgress,
  listProjectVariants,
} from "@/server/dashboard";
import { getCreditPrices } from "@/server/credits";
import { getTierPresets } from "@/server/models";

export const metadata: Metadata = { title: appTitle("ads") };

async function AdContent({ params }: { params: PageProps<"/app/ads/[adId]">["params"] }) {
  const { adId } = await params;
  const { workspace } = await getAppContext();
  const project = await getAdProject(workspace.id, adId);
  if (!project) notFound();
  // Not sent off yet: continue it in the wizard.
  if (project.status === "draft") redirect(createAdHref({ draft: project.id }));

  const [variants, progress, presets, prices] = await Promise.all([
    listProjectVariants(workspace.id, project.id),
    listProjectProgress(workspace.id, project.id),
    getTierPresets(),
    getCreditPrices(),
  ]);
  const settings = readAdDraft(project.settings);
  // "Make more variations": the script's hooks and the tier's extra-hook price (models table)
  const variations = settings.script && {
    savedHooks: settings.script.hooks,
    pricePerHook: prices.hook[settings.tier],
    defaultStyle: settings.scriptSettings.hookStyles[0] ?? settings.script.hooks[0].style,
  };
  // B-roll clips per ad: the ones actually set up, else what the tier makes
  const brollSteps = new Set(
    progress.jobs.flatMap((job) => (job.step?.startsWith("broll:") ? [job.step] : [])),
  );
  const preset = presets.find((item) => item.tier === settings.tier);
  const brollClips = brollSteps.size || (settings.broll ? (preset?.brollClips ?? 0) : 0);
  const details = [
    languageById(settings.language).name,
    `${labelOf(captionStyles, settings.captionStyle)} captions`,
    labelOf(musicMoods, settings.music),
    settings.broll ? "B-roll" : "No B-roll",
    settings.formats.map((format) => labelOf(adFormats, format)).join(", "),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            {project.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{details.join(" · ")}</p>
        </div>
        <Button
          nativeButton={false}
          render={<Link href={appHref("create")} />}
          size="sm"
          variant="outline"
        >
          <SparklesIcon aria-hidden />
          Create another ad
        </Button>
      </div>
      <AdStatus
        projectId={project.id}
        brollClips={brollClips}
        variations={variations}
        initial={{
          variants: variants.map((variant) => ({
            id: variant.id,
            kind: variant.kind,
            hook_text: variant.hook_text,
            language: variant.language,
            tier: variant.tier,
            formats: variant.formats,
            status: variant.status,
            watermarked: variant.watermarked,
            error: variant.error,
            captions: variant.captions,
            caption_rerenders: variant.caption_rerenders,
          })),
          ...progress,
        }}
      />
    </div>
  );
}

// /app/ads/<id> — one ad (with its hook variations) and its live status.
export default function AdPage({ params }: PageProps<"/app/ads/[adId]">) {
  return (
    <PageContainer>
      <Link
        href={appHref("ads")}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon aria-hidden className="size-4" />
        All ads
      </Link>
      <Suspense fallback={<CardGridSkeleton count={3} tall />}>
        <AdContent params={params} />
      </Suspense>
    </PageContainer>
  );
}
