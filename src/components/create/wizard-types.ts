import type { ToneId } from "@config/brand-kit";
import type { SampleAd } from "@config/samples";
import type { AdDraft } from "@/lib/ad-draft";
import type { AdTier, CreditPrices } from "@/lib/credit-estimate";
import type { LibraryPresenter } from "@/lib/presenter-filters";
import type { ProductCategory } from "@/lib/presenter-recommend";
import type { PickerVoice } from "@/components/voices/voice-picker";

// What the create-ad wizard gets from the page (src/app/(dashboard)/app/create/page.tsx).

export type WizardProduct = {
  id: string;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  /** Has benefits / pain points (sharper scripts). */
  hasNotes: boolean;
  /** Guessed from its words (for presenter recommendations). */
  category: ProductCategory | null;
};

export type WizardBrandKit = { id: string; name: string; isDefault: boolean; tone: ToneId };

export type WizardTier = {
  id: AdTier;
  label: string;
  /** Short label from the tier's presenter model (e.g. "HD"). */
  badge: string | null;
  description: string | null;
  example: SampleAd | null;
};

export type WizardData = {
  workspaceId: string;
  currency: string;
  products: WizardProduct[];
  brandKits: WizardBrandKit[];
  presenters: LibraryPresenter[];
  favoritePresenters: string[];
  voices: PickerVoice[];
  tiers: WizardTier[];
  /** Credit prices from the models table (same as estimateCredits). */
  prices: CreditPrices;
  /** Only free-trial credits: Standard only, watermarked. */
  trialOnly: boolean;
  /** The visible "AI-generated" label is expected here (India): warn when it's switched off. */
  aiLabelExpected: boolean;
  /** A product link the user came with (?url=), offered for import. */
  importUrl: string;
};

/** Props every step gets. */
export type StepProps = {
  draft: AdDraft;
  change: (patch: Partial<AdDraft> | ((draft: AdDraft) => Partial<AdDraft>)) => void;
  data: WizardData;
};
