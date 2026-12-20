import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminConfig, adminHref } from "@config/admin";
import { siteConfig } from "@config/site";
import { DailyChart } from "@/components/admin/daily-chart";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { CardGridSkeleton } from "@/components/dashboard/skeletons";
import { revenueInr, type PeriodTotals } from "@/lib/admin-stats";
import { requireAdmin } from "@/server/admin";
import { getAdminOverview } from "@/server/admin-overview";

// /admin — the overview: signups, active workspaces, ads made, revenue, provider cost, gross
// margin, failure rate per model, and simple daily charts. Admin only (ADMIN_EMAILS).

export const metadata: Metadata = {
  title: `Admin · ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

const count = (value: number) => value.toLocaleString("en-IN");
const rupees = (value: number) => `₹${Math.round(value).toLocaleString("en-IN")}`;
const pct = (value: number | null) => (value === null ? "—" : `${value}%`);

function Tile({
  label,
  value,
  detail,
  href,
}: {
  label: string;
  value: string;
  detail?: string;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-2xl font-bold tabular-nums">{value}</p>
      {detail && <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{detail}</p>}
    </>
  );
  return href ? (
    <Link
      href={href}
      className="block card-hover rounded-2xl glass p-4 outline-none hover:bg-white/5 focus-visible:ring-3 focus-visible:ring-ring/60"
    >
      {body}
    </Link>
  ) : (
    <div className="rounded-2xl glass p-4">{body}</div>
  );
}

const split = (pick: (period: PeriodTotals) => number, periods: Record<string, PeriodTotals>) =>
  `today ${count(pick(periods.today!))} · 7 days ${count(pick(periods.week!))}`;

async function Overview() {
  await requireAdmin();
  const { days, periods, counts, models } = await getAdminOverview(new Date());
  const { usdToInr, chartDays } = adminConfig;
  const month = periods.month;

  return (
    <div className="space-y-8">
      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label={`Signups (${chartDays} days)`}
          value={count(month.signups)}
          detail={split((period) => period.signups, periods)}
        />
        <Tile
          label="Active workspaces (30 days)"
          value={count(counts.active_workspaces_30d)}
          detail={`7 days ${count(counts.active_workspaces_7d)} · ${count(counts.workspaces)} in all · ${count(counts.paying_workspaces)} paying`}
        />
        <Tile
          label={`Ads made (${chartDays} days)`}
          value={count(month.adsReady)}
          detail={split((period) => period.adsReady, periods)}
        />
        <Tile
          label="Job failure rate (30 days)"
          value={pct(month.failureRatePercent)}
          detail={`${count(month.jobsFailed)} of ${count(month.jobsFinished)} jobs`}
          href={adminHref("jobs", { filter: "failed" })}
        />
        <Tile
          label={`Revenue (${chartDays} days)`}
          value={rupees(month.revenueInr)}
          detail={`today ${rupees(periods.today.revenueInr)} · 7 days ${rupees(periods.week.revenueInr)}`}
        />
        <Tile
          label={`Provider cost (${chartDays} days)`}
          value={rupees(month.providerCostInr)}
          detail={`today ${rupees(periods.today.providerCostInr)} · 7 days ${rupees(periods.week.providerCostInr)}`}
        />
        <Tile
          label={`Gross margin (${chartDays} days)`}
          value={pct(month.grossMarginPercent)}
          detail={`7 days ${pct(periods.week.grossMarginPercent)}`}
        />
        <Tile
          label="Needs you"
          value={`${count(counts.open_reports)} reports`}
          detail={`${count(counts.stuck_jobs)} stuck jobs · ${count(counts.suspended_users)} suspended people`}
          href={adminHref("reports")}
        />
      </section>

      <section aria-label="Charts" className="grid gap-4 lg:grid-cols-2">
        <DailyChart
          title="Signups per day"
          unit="count"
          days={days.map((day) => day.day)}
          series={[{ label: "Signups", values: days.map((day) => day.signups) }]}
        />
        <DailyChart
          title="Ads made per day"
          unit="count"
          days={days.map((day) => day.day)}
          series={[{ label: "Ads", values: days.map((day) => day.ads_ready) }]}
        />
        <div className="lg:col-span-2">
          <DailyChart
            title="Revenue and provider cost per day"
            unit="inr"
            days={days.map((day) => day.day)}
            series={[
              { label: "Revenue", values: days.map((day) => revenueInr(day, usdToInr)) },
              {
                label: "Provider cost",
                values: days.map((day) => day.provider_cost_usd * usdToInr),
              },
            ]}
          />
        </div>
      </section>

      <section aria-labelledby="models-title">
        <h2 id="models-title" className="mb-2 font-heading text-lg font-semibold">
          Failure rate per model (30 days)
        </h2>
        {models.length === 0 ? (
          <p className="text-sm text-muted-foreground">No finished jobs in the last 30 days.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">
                    Model
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">
                    Jobs
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">
                    Failed
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">
                    Failure rate
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">
                    Cost
                  </th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {models.map((model) => (
                  <tr key={model.model_id} className="border-t border-border">
                    <td className="px-4 py-2">
                      {model.name}
                      <span className="block text-xs text-muted-foreground">{model.type}</span>
                    </td>
                    <td className="px-4 py-2 text-right">{count(model.finished)}</td>
                    <td className="px-4 py-2 text-right">
                      {model.failed > 0 ? (
                        <Link
                          href={adminHref("jobs", { filter: "failed", model: model.model_id })}
                          className="underline decoration-danger/60 underline-offset-4"
                        >
                          {count(model.failed)}
                        </Link>
                      ) : (
                        0
                      )}
                    </td>
                    <td className="px-4 py-2 text-right">{pct(model.failureRatePercent)}</td>
                    <td className="px-4 py-2 text-right">{rupees(model.costInr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs text-muted-foreground">
        Money in ₹: USD payments and provider costs at ₹{usdToInr} per $ (change it in
        config/admin.ts). Provider cost = what each finished job cost us: the provider&apos;s price
        when it tells us, else our estimate from the models table (fal never tells). Jobs made
        before 19 Dec 2026 have no estimate. Days are India days.
      </p>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <PageContainer>
      <PageHeader title="Overview" description="How the business is doing, in one place." />
      <Suspense fallback={<CardGridSkeleton count={8} />}>
        <Overview />
      </Suspense>
    </PageContainer>
  );
}
