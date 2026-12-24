import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CoinsIcon,
  FileTextIcon,
  ReceiptIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { appHref, appTitle } from "@config/app";
import { jobKindLabels, ledgerEntryLabels, ledgerHistory } from "@config/billing";
import {
  adsFor,
  creditCosts,
  creditValidity,
  freeTrial,
  getPlan,
  isPlanId,
  plans,
  topUpPacks,
} from "@config/pricing";
import { formatPrice } from "@config/site";
import { CheckoutButton } from "@/components/billing/checkout-button";
import { RedeemInvite } from "@/components/billing/redeem-invite";
import { LedgerFilters } from "@/components/billing/ledger-filters";
import { LiveCredits } from "@/components/dashboard/live-credits";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader, SectionHeading } from "@/components/dashboard/page-header";
import {
  BalanceSkeleton,
  HistorySkeleton,
  InviteCodeSkeleton,
  ListSkeleton,
  PlansSkeleton,
} from "@/components/dashboard/skeletons";
import { Reveal } from "@/components/motion/page-transition";
import { Badge } from "@/components/ui/badge";
import { normalizeInviteCode } from "@/lib/beta";
import {
  creditSchedule,
  ledgerFiltersQuery,
  readLedgerFilters,
  type LedgerFilters as Filters,
} from "@/lib/billing";
import {
  getAppContext,
  getCreditLots,
  getLedgerPage,
  getPayments,
  getSubscription,
  type LedgerRow,
} from "@/server/dashboard";
import { getRedeemedInvite } from "@/server/invites";

export const metadata: Metadata = { title: appTitle("billing") };

const format = (credits: number) => credits.toLocaleString("en-IN");
const day = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** The workspace's currency for prices. */
const priceCurrency = (currency: string) => (currency === "USD" ? "USD" : "INR");

async function BalanceAndPlan() {
  const { workspace, credits } = await getAppContext();
  const [subscription, lots] = await Promise.all([
    getSubscription(workspace.id),
    getCreditLots(workspace.id),
  ]);
  const plan =
    subscription && isPlanId(subscription.plan_id) ? getPlan(subscription.plan_id) : null;
  const [nextExpiry] = creditSchedule(credits, lots);
  const end = subscription?.current_period_end;

  let planLine = `${format(freeTrial.credits)} trial credits for ${creditValidity.trialDays} days · ${freeTrial.tier} ads only${freeTrial.watermarked ? ", watermarked" : ""}`;
  if (plan && subscription?.status === "past_due") {
    planLine = `Payment due: this plan's month ended${end ? ` on ${day(end)}` : ""}. Renew to get this month's ${format(plan.credits)} credits.`;
  } else if (plan && subscription?.cancel_at_period_end) {
    planLine = `Cancelled: ends${end ? ` on ${day(end)}` : " at the end of the month"}. Your credits stay until they expire.`;
  } else if (plan) {
    planLine = `${format(plan.credits)} credits every month${end ? ` · paid until ${day(end)}` : ""}`;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="rounded-2xl glass p-6">
        <h2 className="text-sm font-medium text-muted-foreground">Credit balance</h2>
        <p className="mt-2 flex items-center gap-2 font-heading text-4xl font-bold tabular-nums">
          <CoinsIcon aria-hidden className="size-7 text-brand-cyan" />
          <LiveCredits workspaceId={workspace.id} initial={credits} name="billing" />
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          About {adsFor(credits)} standard ads ({creditCosts.standardAd.credits} credits each)
        </p>
        {nextExpiry && (
          <p className="mt-3 text-sm">
            {format(nextExpiry.credits)} of them expire on {day(nextExpiry.expiresAt)}.
          </p>
        )}
      </section>
      <section className="rounded-2xl glass p-6">
        <h2 className="text-sm font-medium text-muted-foreground">Current plan</h2>
        <p className="mt-2 flex items-center gap-2 font-heading text-2xl font-bold">
          {plan ? plan.name : "Free trial"}
          {subscription?.status === "past_due" && <Badge variant="destructive">Payment due</Badge>}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{planLine}</p>
      </section>
    </div>
  );
}

async function PlansAndPacks() {
  const { workspace } = await getAppContext();
  const subscription = await getSubscription(workspace.id);
  const currency = priceCurrency(workspace.currency);
  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const current = subscription?.plan_id === plan.id;
          return (
            <article
              key={plan.id}
              className="flex card-hover flex-col rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-lg font-semibold">{plan.name}</h3>
                {current ? (
                  <Badge variant="secondary">Your plan</Badge>
                ) : (
                  plan.popular && <Badge variant="new">Most popular</Badge>
                )}
              </div>
              <p className="mt-2 font-heading text-3xl font-bold">
                {formatPrice(plan.price[currency], currency)}
                <span className="text-sm font-normal text-muted-foreground"> / month</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {format(plan.credits)} credits · about {adsFor(plan.credits)} standard ads
              </p>
              <p className="mt-3 mb-5 flex-1 text-sm text-muted-foreground">{plan.description}</p>
              <CheckoutButton
                item={{ kind: "plan", planId: plan.id }}
                label={current ? "Renew" : subscription ? `Switch to ${plan.name}` : "Upgrade"}
                variant={plan.popular || current ? "default" : "outline"}
              />
            </article>
          );
        })}
      </div>

      <div>
        <h3 className="font-heading text-base font-semibold">Extra credits</h3>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          One-off packs on top of any plan or the trial. They last {creditValidity.topUpMonths}{" "}
          months.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {topUpPacks.map((pack) => (
            <article
              key={pack.id}
              className="flex card-hover flex-col gap-3 rounded-2xl border border-border bg-surface p-4"
            >
              <div>
                <p className="font-heading text-xl font-bold tabular-nums">
                  {format(pack.credits)} credits
                </p>
                <p className="text-sm text-muted-foreground">
                  {formatPrice(pack.price[currency], currency)} · about {adsFor(pack.credits)}{" "}
                  standard ads
                </p>
              </div>
              <CheckoutButton item={{ kind: "topup", packId: pack.id }} label="Buy" />
            </article>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Plan credits roll over once: unused credits stay for {creditValidity.planRolloverMonths}{" "}
        more month after their month. Free-trial credits last {creditValidity.trialDays} days. We
        always use the credits that expire first.
      </p>
    </div>
  );
}

function rowLabel(row: LedgerRow) {
  if (row.note) return row.note;
  const job = row.jobs?.kind ? jobKindLabels[row.jobs.kind] : null;
  const label = ledgerEntryLabels[row.type] ?? row.type;
  return job ? `${label}: ${job}` : label;
}

function pageHref(filters: Filters, page: number) {
  const query = ledgerFiltersQuery({ ...filters, page });
  return `${appHref("billing")}${query ? `?${query}` : ""}#history`;
}

async function CreditHistory({
  searchParams,
}: {
  searchParams: PageProps<"/app/billing">["searchParams"];
}) {
  const filters = readLedgerFilters(await searchParams);
  const { workspace } = await getAppContext();
  const { rows, total } = await getLedgerPage(workspace.id, filters);
  const pages = Math.max(1, Math.ceil(total / ledgerHistory.pageSize));

  return (
    <div className="space-y-4">
      <LedgerFilters filters={filters} />
      {rows.length === 0 ? (
        <EmptyState
          icon={ReceiptIcon}
          title="Nothing here"
          description="No credit activity matches these filters. Every top-up, job, refund and expiry is listed here."
        />
      ) : (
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
                    {day(row.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    {rowLabel(row)}
                    {row.expires_at && (
                      <span className="block text-xs text-muted-foreground">
                        Valid until {day(row.expires_at)}
                      </span>
                    )}
                  </td>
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
      )}
      {pages > 1 && (
        <nav
          aria-label="Credit history pages"
          className="flex items-center justify-between gap-2 text-sm"
        >
          {filters.page > 1 ? (
            <Link
              href={pageHref(filters, filters.page - 1)}
              className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
            >
              <ChevronLeftIcon aria-hidden className="size-4" />
              Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground">
            Page {Math.min(filters.page, pages)} of {pages}
          </span>
          {filters.page < pages ? (
            <Link
              href={pageHref(filters, filters.page + 1)}
              className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
            >
              Older
              <ChevronRightIcon aria-hidden className="size-4" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}

async function Invoices() {
  const { workspace } = await getAppContext();
  const payments = await getPayments(workspace.id);
  if (payments.length === 0) {
    return (
      <EmptyState
        icon={FileTextIcon}
        title="No invoices yet"
        description="Your payments and invoices will be listed here. Invoice downloads arrive with online payments."
      />
    );
  }
  return (
    <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
      {payments.map((payment) => (
        <li
          key={payment.id}
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
        >
          <div className="min-w-0">
            <p className="font-medium">
              {payment.description ?? `${format(payment.credits)} credits`}
            </p>
            <p className="text-xs text-muted-foreground">
              {day(payment.paid_at ?? payment.created_at)} ·{" "}
              {formatPrice(payment.amount_minor / 100, priceCurrency(payment.currency), 2)} ·{" "}
              {payment.status === "succeeded" ? "Paid" : payment.status}
            </p>
          </div>
          <span className="text-xs text-muted-foreground">
            {payment.invoice_number ?? "Invoice: coming soon"}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** "Have an invite code?": the box, or which code the workspace already used. */
async function InviteCode({
  searchParams,
}: {
  searchParams: PageProps<"/app/billing">["searchParams"];
}) {
  const { workspace } = await getAppContext();
  const [redeemed, params] = await Promise.all([getRedeemedInvite(workspace.id), searchParams]);
  if (redeemed) {
    return (
      <p className="text-sm text-muted-foreground">
        Your workspace used the invite code{" "}
        <span className="font-medium text-foreground">{redeemed.code}</span> on{" "}
        {day(redeemed.redeemedAt)} ({format(redeemed.credits)} bonus credits). One code per
        workspace.
      </p>
    );
  }
  const initial = normalizeInviteCode(params.invite) ?? "";
  return (
    <div className="space-y-2">
      <RedeemInvite initialCode={initial} />
      <p className="text-xs text-muted-foreground">
        One code per workspace. Bonus credits don&apos;t expire and work like the free trial
        (Standard ads with a watermark) until you buy credits or a plan.
      </p>
    </div>
  );
}

export default function BillingPage({ searchParams }: PageProps<"/app/billing">) {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("billing")}
        description="Your balance, plan, extra credits and every credit in and out."
      />
      <div className="space-y-10">
        <Reveal fallback={<BalanceSkeleton />}>
          <BalanceAndPlan />
        </Reveal>
        <section aria-labelledby="plans-title">
          <SectionHeading id="plans-title" className="mb-4">
            Plans and credits
          </SectionHeading>
          <Reveal fallback={<PlansSkeleton />}>
            <PlansAndPacks />
          </Reveal>
        </section>
        <section id="invite" aria-labelledby="invite-title" className="scroll-mt-20">
          <SectionHeading id="invite-title" className="mb-4">
            Have an invite code?
          </SectionHeading>
          <Reveal fallback={<InviteCodeSkeleton />}>
            <InviteCode searchParams={searchParams} />
          </Reveal>
        </section>
        <section id="history" aria-labelledby="history-title" className="scroll-mt-20">
          <SectionHeading id="history-title" className="mb-4">
            Credit history
          </SectionHeading>
          <Reveal fallback={<HistorySkeleton />}>
            <CreditHistory searchParams={searchParams} />
          </Reveal>
        </section>
        <section aria-labelledby="invoices-title">
          <SectionHeading id="invoices-title" className="mb-4">
            Invoices
          </SectionHeading>
          <Reveal fallback={<ListSkeleton rows={2} />}>
            <Invoices />
          </Reveal>
        </section>
      </div>
    </PageContainer>
  );
}
