"use client";

import { SparklesIcon, UsersRoundIcon } from "lucide-react";
import { useMemo } from "react";
import { languageById } from "@config/scripts";
import type { StepProps } from "@/components/create/wizard-types";
import { CustomPresenterCard } from "@/components/presenters/custom-presenter-card";
import { PresenterBrowser } from "@/components/presenters/presenter-browser";
import { PresenterCard } from "@/components/presenters/presenter-card";
import { productCategories, recommendPresenters } from "@/lib/presenter-recommend";

// Step 3: 3 presenters recommended for the product's category (and the ad's language), then
// the whole library with its filters. Every presenter is an AI face (rule 5).

export function StepPresenter({ draft, change, data }: StepProps) {
  const product = data.products.find((item) => item.id === draft.productId);
  const language = languageById(draft.language);
  const category = productCategories.find((item) => item.id === product?.category);
  const recommended = useMemo(
    () =>
      recommendPresenters(data.presenters, {
        category: product?.category ?? null,
        language: language.adLanguage,
      }),
    [data.presenters, product?.category, language.adLanguage],
  );

  if (data.presenters.length === 0) {
    return (
      <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-border p-10 text-center">
        <UsersRoundIcon aria-hidden className="size-8 text-muted-foreground" />
        <p className="font-medium">The presenter library is on its way</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          AI presenters for English, Hindi and Hinglish ads will appear here soon. Your draft is
          saved: come back to finish it.
        </p>
      </div>
    );
  }

  const choose = (presenterId: string) => change({ presenterId });

  return (
    <div className="space-y-6">
      {recommended.length > 0 && (
        <section aria-labelledby="recommended-presenters" className="space-y-3">
          <div>
            <h3
              id="recommended-presenters"
              className="flex items-center gap-2 font-heading text-lg font-semibold"
            >
              <SparklesIcon aria-hidden className="size-4 text-brand-violet" />
              Recommended for you
            </h3>
            <p className="text-sm text-muted-foreground">
              {category
                ? `Good fits for ${category.label} ads in ${language.name}.`
                : `Good fits for ${language.name} ads.`}
            </p>
          </div>
          {/* phones: wide enough to read, swipe sideways for the third one */}
          <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-1 sm:mx-0 sm:grid sm:max-w-xl sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:p-0">
            {recommended.map((presenter) => (
              <li key={presenter.id} className="w-36 shrink-0 snap-start sm:w-auto">
                <PresenterCard
                  presenter={presenter}
                  selected={presenter.id === draft.presenterId}
                  onSelect={() => choose(presenter.id)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="all-presenters" className="space-y-3">
        <h3 id="all-presenters" className="font-heading text-lg font-semibold">
          All presenters
        </h3>
        <PresenterBrowser
          presenters={data.presenters}
          initialFavorites={data.favoritePresenters}
          initialFilters={{ language: language.adLanguage }}
          selectedId={draft.presenterId}
          onSelect={(presenter) => choose(presenter.id)}
        />
      </section>
      <CustomPresenterCard />
    </div>
  );
}
