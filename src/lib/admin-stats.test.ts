import { describe, expect, it } from "vitest";
import {
  daysBefore,
  grossMargin,
  percent,
  periodTotals,
  revenueInr,
  totals,
  type DailyStats,
} from "./admin-stats";

const row = (day: string, extra: Partial<DailyStats> = {}): DailyStats => ({
  day,
  signups: 0,
  ads_ready: 0,
  jobs_finished: 0,
  jobs_failed: 0,
  revenue_inr_minor: 0,
  revenue_usd_minor: 0,
  provider_cost_usd: 0,
  ...extra,
});

describe("admin overview numbers", () => {
  it("converts paise and cents to rupees", () => {
    expect(revenueInr(row("2026-12-19", { revenue_inr_minor: 199_900 }), 88)).toBe(1999);
    expect(revenueInr(row("2026-12-19", { revenue_usd_minor: 2900 }), 88)).toBe(2552);
  });

  it("works out margin and failure rate, or null when there is nothing to divide", () => {
    expect(grossMargin(1000, 250)).toBe(75);
    expect(grossMargin(1000, 1200)).toBe(-20);
    expect(grossMargin(0, 50)).toBeNull();
    expect(percent(1, 3)).toBe(33.3);
    expect(percent(1, 0)).toBeNull();
  });

  it("adds up a period", () => {
    const result = totals(
      [
        row("2026-12-18", {
          signups: 2,
          ads_ready: 3,
          jobs_finished: 8,
          jobs_failed: 2,
          revenue_inr_minor: 499_900,
          provider_cost_usd: 5,
        }),
        row("2026-12-19", { signups: 1, jobs_finished: 2, provider_cost_usd: 2.5 }),
      ],
      88,
    );
    expect(result).toEqual({
      signups: 3,
      adsReady: 3,
      jobsFinished: 10,
      jobsFailed: 2,
      revenueInr: 4999,
      providerCostInr: 660,
      grossMarginPercent: 86.8,
      failureRatePercent: 20,
    });
  });

  it("counts calendar days back across months and years", () => {
    expect(daysBefore("2026-12-19", 6)).toBe("2026-12-13");
    expect(daysBefore("2027-01-03", 5)).toBe("2026-12-29");
    expect(daysBefore("2024-03-01", 1)).toBe("2024-02-29");
  });

  it("splits rows into today, 7 days and 30 days", () => {
    const rows = [
      row("2026-11-15", { signups: 100 }), // older than 30 days: left out
      row("2026-11-20", { signups: 10 }),
      row("2026-12-13", { signups: 5 }),
      row("2026-12-19", { signups: 1 }),
    ];
    const result = periodTotals(rows, "2026-12-19", 88);
    expect(result.today.signups).toBe(1);
    expect(result.week.signups).toBe(6);
    expect(result.month.signups).toBe(16);
  });
});
