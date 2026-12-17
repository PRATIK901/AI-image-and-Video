import { PaletteIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { appTitle } from "@config/app";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { CardGridSkeleton } from "@/components/dashboard/skeletons";
import { Uploader } from "@/components/dashboard/uploader";
import { Badge } from "@/components/ui/badge";
import { getPublicUrl } from "@/lib/r2";
import { getAppContext, listBrandKits } from "@/server/dashboard";
import { saveBrandLogo } from "./actions";

export const metadata: Metadata = { title: appTitle("brandKit") };

/** Public address of a stored logo; null while R2 isn't set up (the page still works). */
function logoUrl(key: string | null | undefined) {
  if (!key) return null;
  try {
    return getPublicUrl(key);
  } catch {
    return null;
  }
}

async function BrandKits() {
  const { workspace } = await getAppContext();
  const kits = await listBrandKits(workspace.id);
  const defaultKit = kits.find((kit) => kit.is_default) ?? kits[0];
  return (
    <div className="space-y-10">
      <section aria-labelledby="logo-heading" className="max-w-xl space-y-3">
        <div>
          <h2 id="logo-heading" className="font-heading text-lg font-semibold">
            Logo
          </h2>
          <p className="text-sm text-muted-foreground">
            Shown on the end card of your ads. A PNG with a transparent background looks best.
          </p>
        </div>
        <Uploader
          workspaceId={workspace.id}
          kind="logo"
          onUploaded={saveBrandLogo}
          currentUrl={logoUrl(defaultKit?.logo_key)}
        />
      </section>

      {kits.length === 0 ? (
        <EmptyState
          icon={PaletteIcon}
          title="Set up your brand kit"
          description="Add your brand colours, font and tone of voice once — every ad and end card will use them. The full brand-kit editor is coming in the next update."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kits.map((kit) => {
            const logo = logoUrl(kit.logo_key);
            return (
              <article key={kit.id} className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    {logo && (
                      // eslint-disable-next-line @next/next/no-img-element -- user file from our storage
                      <img
                        src={logo}
                        alt={`${kit.name} logo`}
                        className="size-10 shrink-0 rounded-lg bg-white/5 object-contain"
                      />
                    )}
                    <h2 className="truncate font-medium">{kit.name}</h2>
                  </div>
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
            );
          })}
        </div>
      )}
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
