// The overview numbers of /admin, worked out from the database's daily rows
// (admin_daily_stats: one row per India day). Pure functions: tested in admin-stats.test.ts.

export type DailyStats = {
  day: string; // "YYYY-MM-DD" (India)
  signups: number;
  ads_ready: number;
  jobs_finished: number;
  jobs_failed: number;
  revenue_inr_minor: number;
  revenue_usd_minor: number;
  provider_cost_usd: number;
};

export type PeriodTotals = {
  signups: number;
  adsReady: number;
  jobsFinished: number;
  jobsFailed: number;
  /** Payments received, USD ones converted at `usdToInr`, in ₹. */
  revenueInr: number;
  /** What the AI providers cost us (USD × `usdToInr`), in ₹. */
  providerCostInr: number;
  /** (revenue − provider cost) / revenue, in %; null without revenue. */
  grossMarginPercent: number | null;
  /** Failed / finished jobs, in %; null without finished jobs. */
  failureRatePercent: number | null;
};

/** One day's revenue in ₹ (paise and cents → rupees; USD at `usdToInr`). */
export const revenueInr = (row: DailyStats, usdToInr: number) =>
  row.revenue_inr_minor / 100 + (row.revenue_usd_minor / 100) * usdToInr;

/** Share in % with one decimal, or null when there is nothing to divide by. */
export function percent(part: number, whole: number): number | null {
  if (!(whole > 0)) return null;
  return Math.round((part / whole) * 1000) / 10;
}

/** Gross margin in %: what is left of the revenue after provider costs. */
export const grossMargin = (revenue: number, cost: number) => percent(revenue - cost, revenue);

/** Adds up the rows (call with the days of one period). */
export function totals(rows: DailyStats[], usdToInr: number): PeriodTotals {
  const sum = (pick: (row: DailyStats) => number) =>
    rows.reduce((total, row) => total + pick(row), 0);
  const revenue = sum((row) => revenueInr(row, usdToInr));
  const cost = sum((row) => Number(row.provider_cost_usd)) * usdToInr;
  const finished = sum((row) => row.jobs_finished);
  const failed = sum((row) => row.jobs_failed);
  return {
    signups: sum((row) => row.signups),
    adsReady: sum((row) => row.ads_ready),
    jobsFinished: finished,
    jobsFailed: failed,
    revenueInr: revenue,
    providerCostInr: cost,
    grossMarginPercent: grossMargin(revenue, cost),
    failureRatePercent: percent(failed, finished),
  };
}

/** "YYYY-MM-DD" `days` days before `day` (calendar days; no time zones involved). */
export function daysBefore(day: string, days: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year!, month! - 1, date! - days)).toISOString().slice(0, 10);
}

/** Today, the last 7 days and the last 30 days (each ending with `today`). */
export function periodTotals(rows: DailyStats[], today: string, usdToInr: number) {
  const since = (days: number) => {
    const first = daysBefore(today, days - 1);
    return rows.filter((row) => row.day >= first && row.day <= today);
  };
  return {
    today: totals(since(1), usdToInr),
    week: totals(since(7), usdToInr),
    month: totals(since(30), usdToInr),
  };
}
