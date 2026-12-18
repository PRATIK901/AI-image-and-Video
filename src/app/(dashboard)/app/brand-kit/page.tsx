import { PaletteIcon, StarIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { appTitle, brandKitHref } from "@config/app";
import {
  brandKitDefaults,
  captionFontIds,
  endCardStyleIds,
  MAX_BRAND_KITS,
  toneIds,
} from "@config/brand-kit";
import { BrandKitActions, NewBrandKitButton } from "@/components/brand-kit/brand-kit-actions";
import { BrandKitEditor } from "@/components/brand-kit/brand-kit-editor";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { BrandKitSkeleton } from "@/components/dashboard/skeletons";
import { getPublicUrl } from "@/lib/r2";
import { cn } from "@/lib/utils";
import type { BrandKitInput } from "@/lib/validation/brand-kit";
import { getAppContext, listBrandKits, type BrandKitRow } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("brandKit") };

/** Public address of a stored logo; null while R2 isn't set up (the page still works). */
function logoUrl(key: string | null) {
  if (!key) return null;
  try {
    return getPublicUrl(key);
  } catch {
    return null;
  }
}

/** `value` if it is one of `allowed`, otherwise `fallback`. */
function oneOf<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** A saved kit as form values; anything not set yet gets the default. */
function toFormValues(kit: BrandKitRow): BrandKitInput {
  const defaults = brandKitDefaults;
  return {
    name: kit.name,
    primaryColor: kit.primary_color ?? defaults.primaryColor,
    secondaryColor: kit.secondary_color ?? defaults.secondaryColor,
    accentColor: kit.accent_color ?? defaults.accentColor,
    font: oneOf(kit.font, captionFontIds, defaults.font),
    tone: oneOf(kit.tone_of_voice, toneIds, defaults.tone),
    ctaText: kit.cta_text ?? defaults.ctaText,
    endCardStyle: oneOf(kit.end_card_style, endCardStyleIds, defaults.endCardStyle),
    website: kit.website_url ?? "",
    instagram: kit.instagram_handle ?? "",
  };
}

async function BrandKitContent({
  searchParams,
}: {
  searchParams: PageProps<"/app/brand-kit">["searchParams"];
}) {
  const { kit: wanted } = await searchParams;
  const { workspace } = await getAppContext();
  const kits = await listBrandKits(workspace.id);

  if (kits.length === 0) {
    return (
      <EmptyState
        icon={PaletteIcon}
        title="Set up your brand kit"
        description="Add your logo, colours, caption font and tone once. Every ad and end card will use them."
      >
        <NewBrandKitButton variant="default" label="Create your brand kit" />
      </EmptyState>
    );
  }

  const kit =
    kits.find((candidate) => candidate.id === wanted) ??
    kits.find((candidate) => candidate.is_default) ??
    kits[0];

  return (
    <div className="space-y-5">
      {/* One kit per brand: agencies switch between their clients here. */}
      <nav aria-label="Brand kits" className="flex items-start gap-2">
        <ul className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
          {kits.map((item) => {
            const current = item.id === kit.id;
            return (
              <li key={item.id} className="shrink-0">
                <Link
                  href={brandKitHref(item.id)}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex h-9 max-w-52 items-center gap-2 rounded-full border px-3 text-sm transition-colors motion-reduce:transition-none",
                    current
                      ? "border-brand-violet bg-brand-violet/15 text-foreground"
                      : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
                  )}
                >
                  {/* The kit's main colour as a dot (user data, so inline style). */}
                  <span
                    aria-hidden
                    className="size-3 shrink-0 rounded-full ring-1 ring-border-strong"
                    style={{ backgroundColor: item.primary_color ?? brandKitDefaults.primaryColor }}
                  />
                  <span className="truncate">{item.name}</span>
                  {item.is_default && (
                    <>
                      <StarIcon aria-hidden className="size-3.5 shrink-0 text-brand-cyan" />
                      <span className="sr-only">(default)</span>
                    </>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        <NewBrandKitButton disabled={kits.length >= MAX_BRAND_KITS} />
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {kit.is_default
            ? "Default kit: new ads use it unless you pick another."
            : "New ads can use this kit when you pick it."}{" "}
          {kits.length} of {MAX_BRAND_KITS} kits.
        </p>
        <BrandKitActions kitId={kit.id} kitName={kit.name} isDefault={kit.is_default} />
      </div>

      <BrandKitEditor
        key={kit.id}
        workspaceId={workspace.id}
        kitId={kit.id}
        initial={toFormValues(kit)}
        initialLogos={{ light: logoUrl(kit.logo_key), dark: logoUrl(kit.logo_dark_key) }}
      />
    </div>
  );
}

// /app/brand-kit?kit=<id> — edit one brand kit (the default one when no id is given).
export default function BrandKitPage({ searchParams }: PageProps<"/app/brand-kit">) {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("brandKit")}
        description="Logos, colours, caption font, call to action and tone used on every ad."
      />
      <Suspense fallback={<BrandKitSkeleton />}>
        <BrandKitContent searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
