import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { tierExamples } from "@config/ad-style";
import { adHref, appTitle, createAdHref } from "@config/app";
import { toneIds, type ToneId } from "@config/brand-kit";
import { defaultHookStyles } from "@config/hooks";
import { adTiers } from "@config/pricing";
import { visibleAiLabelDefault } from "@config/safety";
import { sampleAds } from "@config/samples";
import { templateById } from "@config/templates";
import { AdWizard } from "@/components/create/ad-wizard";
import { DraftList } from "@/components/create/draft-list";
import type { WizardData } from "@/components/create/wizard-types";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { WizardSkeleton } from "@/components/dashboard/skeletons";
import { Reveal } from "@/components/motion/page-transition";
import { defaultScriptSettings, readAdDraft, type AdDraft } from "@/lib/ad-draft";
import { productCategory } from "@/lib/presenter-recommend";
import { normalizeProductUrl } from "@/lib/product-url";
import { publicUrlOrNull } from "@/lib/r2";
import { templateDraft } from "@/lib/templates";
import { getCreditPrices, hasTrialOnly } from "@/server/credits";
import {
  getAdProject,
  getAppContext,
  listBrandKits,
  listDrafts,
  listFavoritePresenterIds,
  listPresenters,
  listProducts,
  listVoices,
} from "@/server/dashboard";
import { getTierPresets } from "@/server/models";

export const metadata: Metadata = { title: appTitle("create") };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const toneOf = (value: string | null): ToneId =>
  toneIds.includes(value as ToneId) ? (value as ToneId) : "fun";

// Reads ?draft= (continue a draft), or ?product=, ?template= and ?url= (from the home page,
// templates, sign-up or a product page) for a new ad. Inside <Suspense>.
async function CreateContent({
  searchParams,
}: {
  searchParams: PageProps<"/app/create">["searchParams"];
}) {
  const params = await searchParams;
  const draftId = first(params.draft);
  const { user, workspace } = await getAppContext();

  const [saved, products, kits, presenters, favorites, voices, drafts, presets, prices, trialOnly] =
    await Promise.all([
      draftId ? getAdProject(workspace.id, draftId) : null,
      listProducts(workspace.id),
      listBrandKits(workspace.id),
      listPresenters(),
      listFavoritePresenterIds(user.id),
      listVoices(),
      draftId ? [] : listDrafts(workspace.id),
      getTierPresets(),
      getCreditPrices(),
      hasTrialOnly(workspace.id),
    ]);

  // A draft that was sent off shows its status; a missing one starts a new ad.
  if (draftId && saved?.status !== "draft") redirect(saved ? adHref(saved.id) : createAdHref());

  const defaultKit = kits.find((kit) => kit.is_default) ?? kits[0];
  let draft: AdDraft;
  if (saved) {
    draft = readAdDraft(saved.settings);
  } else {
    // a template (config/templates.ts) fills in its recipe: hooks, tone, music, captions, end card
    const template = templateById(first(params.template));
    const wanted = first(params.product);
    draft = readAdDraft({
      productId: products.some((product) => product.id === wanted) ? wanted : null,
      brandKitId: defaultKit?.id ?? null,
      aiLabel: visibleAiLabelDefault(workspace),
      scriptSettings: {
        ...defaultScriptSettings,
        tone: toneOf(defaultKit?.tone_of_voice ?? null),
        hookStyles: defaultHookStyles,
      },
      ...(template && templateDraft(template)),
    });
  }
  // Free-trial credits only make Standard ads.
  if (trialOnly) draft.tier = "standard";

  const data: WizardData = {
    workspaceId: workspace.id,
    currency: workspace.currency,
    products: products.map((product) => ({
      id: product.id,
      name: product.name,
      brand: product.brand,
      imageUrl: publicUrlOrNull(product.product_images[0]?.storage_key ?? null),
      hasNotes: product.benefits.length > 0,
      category: productCategory(
        [product.name, product.brand, ...product.benefits].filter(Boolean).join(" "),
      ),
    })),
    brandKits: kits.map((kit) => ({
      id: kit.id,
      name: kit.name,
      isDefault: kit.is_default,
      tone: toneOf(kit.tone_of_voice),
    })),
    presenters: presenters.map((presenter) => ({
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
    })),
    favoritePresenters: favorites,
    voices: voices.map((voice) => ({
      id: voice.id,
      name: voice.name,
      language: voice.language,
      gender: voice.gender,
      accent: voice.accent,
      style: voice.style,
      sampleUrl: publicUrlOrNull(voice.preview_audio_key),
      sampleText: voice.sample_text,
    })),
    tiers: adTiers.map((tier) => {
      const avatar = presets.find((preset) => preset.tier === tier.id)?.avatar;
      return {
        id: tier.id,
        label: tier.label,
        badge: avatar?.badge ?? null,
        description: avatar?.description ?? null,
        example: sampleAds.find((sample) => sample.id === tierExamples[tier.id]) ?? null,
      };
    }),
    prices,
    trialOnly,
    aiLabelExpected: visibleAiLabelDefault(workspace),
    importUrl: normalizeProductUrl(first(params.url) ?? "") ?? "",
  };

  return (
    <div className="space-y-8">
      <DraftList
        drafts={drafts.map((item) => ({
          id: item.id,
          name: item.name,
          step: readAdDraft(item.settings).step,
          updatedAt: item.updated_at,
        }))}
      />
      <AdWizard data={data} initialDraft={draft} initialProjectId={saved?.id ?? null} />
    </div>
  );
}

export default function CreateAdPage({ searchParams }: PageProps<"/app/create">) {
  return (
    <PageContainer>
      <PageHeader
        title="Create an ad"
        description="Seven quick steps from product to a ready-to-run video ad. Your choices save as you go."
      />
      <Reveal fallback={<WizardSkeleton />}>
        <CreateContent searchParams={searchParams} />
      </Reveal>
    </PageContainer>
  );
}
