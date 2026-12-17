import { ClapperboardIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { appHref } from "@config/app";
import { getPlan, isPlanId } from "@config/pricing";
import { siteConfig } from "@config/site";
import { upcomingTemplates } from "@config/templates";
import { AdCard } from "@/components/dashboard/ad-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FestivalCard } from "@/components/dashboard/festival-card";
import { CreditUsageChart } from "@/components/dashboard/home/credit-usage-chart";
import { Greeting } from "@/components/dashboard/home/greeting";
import { OnboardingChecklist } from "@/components/dashboard/home/onboarding-checklist";
import { PasteLinkBox } from "@/components/dashboard/home/paste-link-box";
import { Button } from "@/components/ui/button";
import { normalizeProductUrl } from "@/lib/product-url";
import { getAppContext, getChecklist, getCreditUsage, getRecentAds } from "@/server/dashboard";

// The /app home sections. Each is async (reads the session) and sits in its own <Suspense>
// on the page, so they appear one by one instead of all waiting for the slowest.

type SearchParams = PageProps<"/app">["searchParams"];
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export async function HomeHeader() {
  const { user, workspace } = await getAppContext();
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="truncate text-sm text-muted-foreground">{workspace.name}</p>
        <Greeting firstName={user.name.split(" ")[0] ?? ""} />
      </div>
      <Button size="lg" nativeButton={false} render={<Link href={appHref("create")} />}>
        <SparklesIcon aria-hidden />
        Create ad
      </Button>
    </div>
  );
}

export async function HomeChecklist() {
  const { workspace } = await getAppContext();
  return <OnboardingChecklist done={await getChecklist(workspace.id)} />;
}

/** Paste box, pre-filled with a product link carried over from sign-up (?url=), + plan note. */
export async function HomeQuickStart({ searchParams }: { searchParams: SearchParams }) {
  await getAppContext();
  const params = await searchParams;
  const productUrl = normalizeProductUrl(first(params.url) ?? "") ?? "";
  const plan = first(params.plan);
  const chosenPlan = isPlanId(plan) ? getPlan(plan) : null;
  return (
    <div className="space-y-3">
      <PasteLinkBox initialUrl={productUrl} />
      {chosenPlan && (
        <p className="rounded-xl border border-border px-4 py-3 text-sm text-muted-foreground">
          You picked the <strong className="text-foreground">{chosenPlan.name}</strong> plan.
          Payments aren&apos;t live yet, so you&apos;re on the free trial for now.{" "}
          <Link
            href={siteConfig.links.pricing.href}
            className="text-brand-violet underline-offset-4 hover:underline"
          >
            See plans
          </Link>
        </p>
      )}
    </div>
  );
}

export async function HomeRecentAds() {
  const { workspace } = await getAppContext();
  const ads = await getRecentAds(workspace.id, 4);
  return (
    <section aria-labelledby="recent-title" className="h-full">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="recent-title" className="font-heading text-lg font-semibold">
          Recent ads
        </h2>
        {ads.length > 0 && (
          <Link
            href={appHref("ads")}
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            View all
          </Link>
        )}
      </div>
      {ads.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ads.map((ad) => (
            <AdCard key={ad.id} ad={ad} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ClapperboardIcon}
          title="No ads yet"
          description="Your first ad is a product link away. It takes a few minutes and uses your free-trial credits."
        >
          <Button nativeButton={false} render={<Link href={appHref("create")} />}>
            <SparklesIcon aria-hidden />
            Make your first ad
          </Button>
        </EmptyState>
      )}
    </section>
  );
}

export async function HomeUsage() {
  const { workspace, credits } = await getAppContext();
  return <CreditUsageChart days={await getCreditUsage(workspace.id)} balance={credits} />;
}

export async function HomeFestivals() {
  await getAppContext();
  // Month in India (1–12). After reading the session, so it's worked out per request.
  const month = Number(
    new Date().toLocaleDateString("en-US", { timeZone: "Asia/Kolkata", month: "numeric" }),
  );
  const templates = upcomingTemplates(month);
  return (
    <section aria-labelledby="festivals-title">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="festivals-title" className="font-heading text-lg font-semibold">
          Coming up: festival templates
        </h2>
        <Link
          href={appHref("templates")}
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          All templates
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {templates.map((template) => (
          <FestivalCard key={template.id} template={template} upcoming />
        ))}
      </div>
    </section>
  );
}
