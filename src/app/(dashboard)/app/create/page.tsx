import { PackageIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { appTitle } from "@config/app";
import { toneIds, type ToneId } from "@config/brand-kit";
import { festivalTemplates } from "@config/templates";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FestivalCard } from "@/components/dashboard/festival-card";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { PanelSkeleton } from "@/components/dashboard/skeletons";
import { AddProductDialog } from "@/components/products/add-product-dialog";
import { ScriptStudio } from "@/components/scripts/script-studio";
import { normalizeProductUrl } from "@/lib/product-url";
import { publicUrlOrNull } from "@/lib/r2";
import { getAppContext, listBrandKits, listProducts, listVoices } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("create") };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const toneOf = (value: string | null): ToneId =>
  toneIds.includes(value as ToneId) ? (value as ToneId) : "fun";

// Reads ?url=, ?template= and ?product= (from the home page, templates, sign-up or a product
// page). Inside <Suspense>.
async function CreateContent({
  searchParams,
}: {
  searchParams: PageProps<"/app/create">["searchParams"];
}) {
  const params = await searchParams;
  const url = normalizeProductUrl(first(params.url) ?? "") ?? "";
  const template = festivalTemplates.find((item) => item.id === first(params.template));
  const { workspace } = await getAppContext();
  const [products, kits, voices] = await Promise.all([
    listProducts(workspace.id),
    listBrandKits(workspace.id),
    listVoices(),
  ]);
  const wanted = first(params.product);

  return (
    <div className="space-y-8">
      {template && (
        <div className="max-w-sm">
          <p className="mb-2 text-sm font-medium">Template</p>
          <FestivalCard template={template} />
        </div>
      )}
      {url && products.length > 0 && (
        // Came with a product link (home page box, sign-up): offer to import it first.
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
          <p className="min-w-0 text-sm">
            Make an ad for <span className="font-medium break-all">{url}</span>? Import it first.
          </p>
          <AddProductDialog
            workspaceId={workspace.id}
            defaultCurrency={workspace.currency}
            label="Import this product"
            initialUrl={url}
          />
        </div>
      )}
      {products.length === 0 ? (
        <EmptyState
          icon={PackageIcon}
          title="Add a product first"
          description="Scripts are written from your product's name, price, benefits and pain points. Paste its link or add it by hand."
        >
          <AddProductDialog
            workspaceId={workspace.id}
            defaultCurrency={workspace.currency}
            label={url ? "Import this product" : "Add product"}
            initialUrl={url}
          />
        </EmptyState>
      ) : (
        <ScriptStudio
          products={products.map((product) => ({
            id: product.id,
            name: product.name,
            hasNotes: product.benefits.length > 0,
          }))}
          brandKits={kits.map((kit) => ({
            id: kit.id,
            name: kit.name,
            isDefault: kit.is_default,
            tone: toneOf(kit.tone_of_voice),
          }))}
          voices={voices.map((voice) => ({
            id: voice.id,
            name: voice.name,
            language: voice.language,
            gender: voice.gender,
            accent: voice.accent,
            style: voice.style,
            sampleUrl: publicUrlOrNull(voice.preview_audio_key),
            sampleText: voice.sample_text,
          }))}
          initialProductId={products.some((product) => product.id === wanted) ? wanted! : null}
          initialFestival={template?.name ?? null}
        />
      )}
    </div>
  );
}

export default function CreateAdPage({ searchParams }: PageProps<"/app/create">) {
  return (
    <PageContainer>
      <PageHeader
        title="Create an ad"
        description="Start with the script: 5 hooks, one body and a call to action, written for your product."
      />
      <Suspense fallback={<PanelSkeleton className="h-96" />}>
        <CreateContent searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
