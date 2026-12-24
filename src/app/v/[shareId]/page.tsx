import { SparklesIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { siteConfig } from "@config/site";
import { MediaPreconnect } from "@/components/ads/media-preconnect";
import { ReportAdDialog } from "@/components/ads/report-ad-dialog";
import { SharedPlayer } from "@/components/ads/shared-player";
import { Logo } from "@/components/marketing/logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getSharedAd } from "@/server/shared-ads";

// /v/<share id> — the public, view-only page of a shared ad ("Copy share link" on
// /app/ads/<id>). Anyone with the link can watch the finished versions; nobody signs in.
// Kept out of search results (noindex), and the "Made with" badge links to our home page.
// Anyone can "Report this ad" (reports table + an email to the admin, src/server/reports.ts).

export const metadata: Metadata = {
  title: "Shared ad",
  description: `A video ad shared with you. Made with ${siteConfig.name}.`,
  robots: { index: false, follow: false },
};

async function SharedAdContent({ params }: { params: PageProps<"/v/[shareId]">["params"] }) {
  const { shareId } = await params;
  const ad = await getSharedAd(shareId);
  if (!ad) notFound();

  return (
    <div className="space-y-6">
      <div className="space-y-1 text-center">
        {ad.brand && <p className="text-sm text-muted-foreground">{ad.brand}</p>}
        <h1 className="font-heading text-2xl font-bold tracking-tight text-balance sm:text-3xl">
          {ad.title}
        </h1>
        <p className="text-xs text-muted-foreground">
          AI-generated video ad · the presenter is an AI-made person, not a real customer
        </p>
      </div>
      {ad.versions.length > 0 ? (
        <SharedPlayer versions={ad.versions} />
      ) : (
        <p className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
          This ad is still being made. Check back in a few minutes.
        </p>
      )}
      <div className="flex justify-center">
        <ReportAdDialog
          shareId={shareId}
          versions={ad.versions.map((version) => ({ id: version.id, label: version.label }))}
        />
      </div>
    </div>
  );
}

export default function SharedAdPage({ params }: PageProps<"/v/[shareId]">) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 py-6 sm:px-6">
      <MediaPreconnect />
      <header className="flex items-center justify-between gap-3">
        <Logo />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full glass px-3 py-1 text-xs font-medium text-foreground hover:bg-surface-elevated touch:min-h-11"
        >
          <SparklesIcon aria-hidden className="size-3.5 text-brand-violet" />
          Made with {siteConfig.name}
        </Link>
      </header>
      <main id="main" className="flex-1 py-8">
        <Suspense
          fallback={
            <div className="space-y-4" aria-busy="true">
              <Skeleton className="mx-auto h-8 w-64" />
              <Skeleton className="mx-auto aspect-[9/16] max-h-[70dvh] w-full max-w-sm rounded-2xl" />
            </div>
          }
        >
          <SharedAdContent params={params} />
        </Suspense>
      </main>
      <footer className="space-y-3 border-t border-border pt-6 text-center">
        <p className="text-sm text-muted-foreground">{siteConfig.tagline}.</p>
        <Button nativeButton={false} render={<Link href={siteConfig.auth.signup.href} />}>
          Try {siteConfig.name} free
        </Button>
      </footer>
    </div>
  );
}
