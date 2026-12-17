import { PaletteIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { appTitle } from "@config/app";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { CardGridSkeleton } from "@/components/dashboard/skeletons";
import { Badge } from "@/components/ui/badge";
import { getAppContext, listBrandKits } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("brandKit") };

async function BrandKits() {
  const { workspace } = await getAppContext();
  const kits = await listBrandKits(workspace.id);
  if (kits.length === 0) {
    return (
      <EmptyState
        icon={PaletteIcon}
        title="Set up your brand kit"
        description="Add your logo, brand colours, font and tone of voice once — every ad and end card will use them. The brand-kit editor is coming in the next update."
      />
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {kits.map((kit) => (
        <article key={kit.id} className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-medium">{kit.name}</h2>
            {kit.is_default && <Badge variant="secondary">Default</Badge>}
          </div>
          {/* Brand colours are user data, so they are shown with inline styles. */}
          <div className="mt-4 flex gap-2">
            {[kit.primary_color, kit.secondary_color].filter(Boolean).map((color) => (
              <span
                key={color}
                title={color ?? ""}
                className="size-8 rounded-lg ring-1 ring-border-strong"
                style={{ backgroundColor: color ?? undefined }}
              />
            ))}
          </div>
          {kit.tone_of_voice && (
            <p className="mt-3 text-sm text-muted-foreground">{kit.tone_of_voice}</p>
          )}
        </article>
      ))}
    </div>
  );
}

export default function BrandKitPage() {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("brandKit")}
        description="Logo, colours and tone used on every ad."
      />
      <Suspense fallback={<CardGridSkeleton count={3} />}>
        <BrandKits />
      </Suspense>
    </PageContainer>
  );
}
