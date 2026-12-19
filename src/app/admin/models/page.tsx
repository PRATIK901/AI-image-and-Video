import type { Metadata } from "next";
import { Suspense } from "react";
import { adminConfig } from "@config/admin";
import { siteConfig } from "@config/site";
import { ModelRowEditor, PresetEditor, type PresetOption } from "@/components/admin/model-editor";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { ListSkeleton } from "@/components/dashboard/skeletons";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/server/admin";
import {
  listAdminModels,
  listTierPresets,
  publishedCredits,
  type AdminModel,
} from "@/server/admin-models";

// /admin/models — the AI models we sell (switch on / off, credits, our cost, order, badge) and
// which models each ad tier uses. Admin only (ADMIN_EMAILS). Every save is in the audit log.

export const metadata: Metadata = {
  title: `Models · Admin · ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

const tierNames = { standard: "Standard", hd: "HD", premium: "Premium" } as const;

/** "$0.02 per 1 second" → also in ₹. */
function priceText(model: AdminModel) {
  const per = model.unit_size === 1 ? model.unit : `${model.unit_size} ${model.unit}s`;
  const inr = Number(model.cost_usd_per_unit) * adminConfig.usdToInr;
  return `$${Number(model.cost_usd_per_unit)} per ${per} (≈ ₹${inr.toFixed(2)})`;
}

const option = (model: AdminModel): PresetOption => ({
  id: model.id,
  name: model.name,
  enabled: model.enabled,
});

async function Models() {
  await requireAdmin();
  const [models, presets] = await Promise.all([listAdminModels(), listTierPresets()]);
  const types = [...new Set(models.map((model) => model.type))];
  const options = {
    avatar: models.filter((model) => model.type === "avatar").map(option),
    voice: models.filter((model) => model.type === "voice").map(option),
    video: models.filter((model) => model.type === "video").map(option),
  };

  return (
    <div className="space-y-10">
      <section aria-labelledby="tiers-title" className="space-y-3">
        <h2 id="tiers-title" className="font-heading text-lg font-semibold">
          Ad tiers
        </h2>
        <p className="text-sm text-muted-foreground">
          Which models make each kind of ad. A tier&apos;s price is its presenter model&apos;s
          credits. Changes apply to new ads only.
        </p>
        {presets.map((preset) => (
          <div key={preset.tier} className="rounded-2xl glass p-4">
            <h3 className="mb-3 font-heading font-semibold">{tierNames[preset.tier]}</h3>
            <PresetEditor tier={preset.tier} preset={preset} options={options} />
          </div>
        ))}
      </section>

      {types.map((type) => (
        <section key={type} aria-labelledby={`type-${type}`} className="space-y-2">
          <h2 id={`type-${type}`} className="font-heading text-lg font-semibold capitalize">
            {type.replace("_", " ")}
          </h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
            {models
              .filter((model) => model.type === type)
              .map((model) => {
                const published = publishedCredits(model);
                const differs = published !== null && published !== model.credits;
                return (
                  <li key={model.id} className="space-y-3 px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{model.name}</span>
                      {model.tier && <Badge variant="outline">{model.tier}</Badge>}
                      {!model.enabled && <Badge variant="secondary">off</Badge>}
                      <span className="text-xs break-all text-muted-foreground">
                        {model.slug} · {model.provider} · {model.endpoint_id}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Our cost: {priceText(model)}
                      {model.credits_per_hook !== null &&
                        ` · extra hook: ${model.credits_per_hook} credits`}
                    </p>
                    {differs && (
                      <p className="text-xs text-warning">
                        The pricing pages show {published} credits for this (config/pricing.ts):
                        change that file too, or customers see one price and pay another.
                      </p>
                    )}
                    <ModelRowEditor
                      model={{
                        id: model.id,
                        slug: model.slug,
                        enabled: model.enabled,
                        credits: model.credits,
                        cost_usd_per_unit: Number(model.cost_usd_per_unit),
                        sort_order: model.sort_order,
                        badge: model.badge,
                      }}
                    />
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
      <p className="text-xs text-muted-foreground">
        &quot;Our cost&quot; is what the provider charges per unit: it makes the cost estimate of
        new jobs (the overview&apos;s provider cost). Check the provider&apos;s price page before
        changing it. `npm run db:seed-models` stops instead of undoing changes made here: copy them
        into scripts/seed-models.ts, or run it with --overwrite.
      </p>
    </div>
  );
}

export default function AdminModelsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Models"
        description="Switch models on or off, set prices, costs, order and badges, pick each tier's models."
      />
      <Suspense fallback={<ListSkeleton rows={8} />}>
        <Models />
      </Suspense>
    </PageContainer>
  );
}
