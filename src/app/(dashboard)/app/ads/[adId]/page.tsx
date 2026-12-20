import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { adFormats, captionStyles, musicMoods, translations } from "@config/ad-style";
import { appHref, appTitle, createAdHref } from "@config/app";
import { labelOf } from "@config/labels";
import { adLanguageNames, languageById, scriptLanguages, upcomingLanguages } from "@config/scripts";
import { AdHeader } from "@/components/ads/ad-actions";
import { AdStatus } from "@/components/ads/ad-status";
import { BackLink, PageContainer } from "@/components/dashboard/page-header";
import { AdSkeleton } from "@/components/dashboard/skeletons";
import { Reveal } from "@/components/motion/page-transition";
import { readAdDraft } from "@/lib/ad-draft";
import { mediaBaseOrNull } from "@/lib/r2";
import {
  getAdProject,
  getAppContext,
  hasReadyAds,
  listProjectProgress,
  listProjectVariants,
  listVoices,
} from "@/server/dashboard";
import { shareUrl } from "@/server/ads";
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

  const [variants, progress, presets, prices, voices, otherAdsReady] = await Promise.all([
    listProjectVariants(workspace.id, project.id),
    listProjectProgress(workspace.id, project.id),
    getTierPresets(),
    getCreditPrices(),
    listVoices(),
    hasReadyAds(workspace.id, project.id),
  ]);
  const settings = readAdDraft(project.settings);
  // "Make more variations": the script's hooks and the tier's extra-hook price (models table)
  const variations = settings.script && {
    savedHooks: settings.script.hooks,
    pricePerHook: prices.hook[settings.tier],
    defaultStyle: settings.scriptSettings.hookStyles[0] ?? settings.script.hooks[0].style,
  };
  // "Translate": languages we write scripts in, with their voices; the lip-sync model's price
  const translationOptions = settings.script && {
    price: prices.language,
    languages: scriptLanguages.map((language) => ({
      id: language.id,
      adLanguage: language.adLanguage,
      name: language.name,
      voices: voices
        .filter((voice) => voice.language === language.adLanguage)
        .map((voice) => ({ id: voice.id, name: voice.name, gender: voice.gender })),
    })),
    upcoming: upcomingLanguages.map((language) => adLanguageNames[language]),
    // the most an ad may have; the page subtracts the translations it already has
    left: translations.maxPerAd,
    duration: settings.scriptSettings.duration,
    speed: settings.speed,
    gender: voices.find((voice) => voice.id === settings.voiceId)?.gender ?? null,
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
      <AdHeader
        projectId={project.id}
        name={project.name}
        details={details.join(" · ")}
        shareUrl={project.share_id ? shareUrl(project.share_id) : null}
        versions={variants.length}
      />
      <AdStatus
        projectId={project.id}
        firstAdOf={otherAdsReady ? null : workspace.id}
        brollClips={brollClips}
        variations={variations}
        translations={translationOptions}
        mediaBase={mediaBaseOrNull()}
        initial={{
          variants: variants.map((variant) => ({
            id: variant.id,
            kind: variant.kind,
            parent_variant_id: variant.parent_variant_id,
            hook_text: variant.hook_text,
            language: variant.language,
            tier: variant.tier,
            formats: variant.formats,
            status: variant.status,
            watermarked: variant.watermarked,
            error: variant.error,
            captions: variant.captions,
            caption_rerenders: variant.caption_rerenders,
            outputs: variant.outputs,
            thumbnail_key: variant.thumbnail_key,
            created_at: variant.created_at,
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
      <BackLink href={appHref("ads")}>All ads</BackLink>
      <Reveal fallback={<AdSkeleton />}>
        <AdContent params={params} />
      </Reveal>
    </PageContainer>
  );
}
