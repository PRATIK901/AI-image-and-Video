import { CoinsIcon, LinkIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { adsFor, freeTrial, getPlan, isPlanId } from "@config/pricing";
import { siteConfig } from "@config/site";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { normalizeProductUrl } from "@/lib/product-url";
import { getProfile, getWorkspaceSummary, requireOnboardedUser } from "@/server/account";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Dashboard home: welcome, credits, and the product link / plan picked before sign-up.
// Rendered inside <Suspense> (reads the session and ?url= / ?plan=).
export async function AppHome({
  searchParams,
}: {
  searchParams: PageProps<"/app">["searchParams"];
}) {
  const { user, workspaceId } = await requireOnboardedUser();
  const [params, profile, workspace] = await Promise.all([
    searchParams,
    getProfile(user.id),
    getWorkspaceSummary(workspaceId),
  ]);
  const productUrl = normalizeProductUrl(first(params.url) ?? "");
  const plan = first(params.plan);
  const chosenPlan = isPlanId(plan) ? getPlan(plan) : null;
  const firstName = profile?.full_name?.split(" ")[0];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <p className="text-sm text-muted-foreground">{workspace.name}</p>
      <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
        Welcome{firstName ? `, ${firstName}` : ""}!
      </h1>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <CoinsIcon aria-hidden className="size-5 text-brand-cyan" />
          <p className="mt-3 text-sm text-muted-foreground">Your credits</p>
          <p className="font-heading text-3xl font-bold">
            {workspace.credits.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Enough for about {adsFor(workspace.credits)} standard ads.
            {freeTrial.watermarked && " Free-trial ads carry a small watermark."}
          </p>
        </Card>

        <Card className="p-5">
          <SparklesIcon aria-hidden className="size-5 text-brand-violet" />
          <p className="mt-3 font-medium">Make your first ad</p>
          {productUrl ? (
            <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
              <LinkIcon aria-hidden className="size-4 shrink-0" />
              <span className="truncate">{productUrl}</span>
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              Paste a product link, pick a presenter and a language.
            </p>
          )}
          <Button className="mt-4" disabled>
            Create ad — coming soon
          </Button>
        </Card>
      </div>

      {chosenPlan && (
        <Card className="mt-4 p-5 text-sm">
          You picked the <strong>{chosenPlan.name}</strong> plan. Payments aren&apos;t live yet, so
          you&apos;re on the free trial for now.{" "}
          <Link
            href={siteConfig.links.pricing.href}
            className="text-brand-violet underline-offset-4 hover:underline"
          >
            See plans
          </Link>
        </Card>
      )}
    </div>
  );
}
