import { CoinsIcon, ReceiptIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { appTitle } from "@config/app";
import { adsFor, creditCosts, freeTrial, getPlan, isPlanId, plans } from "@config/pricing";
import { formatPrice } from "@config/site";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { ListSkeleton, PanelSkeleton } from "@/components/dashboard/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAppContext, getCreditHistory, getSubscription } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("billing") };

const format = (credits: number) => credits.toLocaleString("en-IN");

const entryLabels: Record<string, string> = {
  topup: "Plan credits",
  reserve: "Ad in progress",
  commit: "Ad finished",
  refund: "Refund (failed job)",
  trial: "Free-trial credits",
  grant: "Bonus credits",
};

async function BalanceAndPlan() {
  const { workspace, credits } = await getAppContext();
  const subscription = await getSubscription(workspace.id);
  const plan =
    subscription && isPlanId(subscription.plan_id) ? getPlan(subscription.plan_id) : null;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="rounded-2xl glass p-6">
        <h2 className="text-sm font-medium text-muted-foreground">Credit balance</h2>
        <p className="mt-2 flex items-center gap-2 font-heading text-4xl font-bold tabular-nums">
          <CoinsIcon aria-hidden className="size-7 text-brand-cyan" />
          {format(credits)}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          About {adsFor(credits)} standard ads ({creditCosts.standardAd.credits} credits each)
        </p>
      </section>
      <section className="rounded-2xl glass p-6">
        <h2 className="text-sm font-medium text-muted-foreground">Current plan</h2>
        <p className="mt-2 font-heading text-2xl font-bold">{plan ? plan.name : "Free trial"}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {plan
            ? `${format(plan.credits)} credits every month`
            : `${format(freeTrial.credits)} trial credits · ${freeTrial.tier} ads only${freeTrial.watermarked ? ", watermarked" : ""}`}
        </p>
      </section>
    </div>
  );
}

async function CreditHistory() {
  const { workspace } = await getAppContext();
  const rows = await getCreditHistory(workspace.id);
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={ReceiptIcon}
        title="No credit activity yet"
        description="Every top-up, ad and refund will be listed here."
      />
    );
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr className="border-b border-border">
            <th scope="col" className="px-4 py-3 font-medium">
              Date
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              What
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Credits
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                {new Date(row.created_at).toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </td>
              <td className="px-4 py-3">{row.note || entryLabels[row.type] || row.type}</td>
              <td
                className={`px-4 py-3 text-right font-medium tabular-nums ${row.amount > 0 ? "text-success" : ""}`}
              >
                {row.amount > 0 ? "+" : "−"}
                {format(Math.abs(row.amount))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function PlanList() {
  const { workspace } = await getAppContext();
  const currency = workspace.currency === "USD" ? "USD" : "INR";
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {plans.map((plan) => (
        <article
          key={plan.id}
          className="flex flex-col rounded-2xl border border-border bg-surface p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-heading text-lg font-semibold">{plan.name}</h3>
            {plan.popular && <Badge variant="new">Most popular</Badge>}
          </div>
          <p className="mt-2 font-heading text-3xl font-bold">
            {formatPrice(plan.price[currency], currency)}
            <span className="text-sm font-normal text-muted-foreground"> / month</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {format(plan.credits)} credits · about {adsFor(plan.credits)} standard ads
          </p>
          <p className="mt-3 flex-1 text-sm text-muted-foreground">{plan.description}</p>
          <Button className="mt-5" variant={plan.popular ? "default" : "outline"} disabled>
            Coming soon
          </Button>
        </article>
      ))}
    </div>
  );
}

export default function BillingPage() {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("billing")}
        description="Your balance, plan and every credit in and out."
      />
      <div className="space-y-10">
        <Suspense fallback={<PanelSkeleton className="h-36" />}>
          <BalanceAndPlan />
        </Suspense>
        <section aria-labelledby="plans-title">
          <h2 id="plans-title" className="font-heading text-lg font-semibold">
            Buy credits
          </h2>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">
            Online payments are being set up. Plans will be available here very soon.
          </p>
          <Suspense fallback={<PanelSkeleton className="h-56" />}>
            <PlanList />
          </Suspense>
        </section>
        <section aria-labelledby="history-title">
          <h2 id="history-title" className="mb-4 font-heading text-lg font-semibold">
            Credit history
          </h2>
          <Suspense fallback={<ListSkeleton rows={4} />}>
            <CreditHistory />
          </Suspense>
        </section>
      </div>
    </PageContainer>
  );
}
