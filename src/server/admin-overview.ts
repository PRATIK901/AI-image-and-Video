import "server-only";

import { adminConfig } from "@config/admin";
import { daysBefore, percent, periodTotals, type DailyStats } from "@/lib/admin-stats";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { indiaToday } from "@/lib/templates";

// Numbers of the /admin overview. Call only after requireAdmin(). Money: payments (succeeded)
// and our provider costs (jobs.cost_usd: the provider's price, else our estimate), both in ₹
// at adminConfig.usdToInr.

export async function getAdminOverview(now: Date) {
  const db = createSupabaseAdminClient();
  const today = indiaToday(now);
  const first = daysBefore(today, adminConfig.chartDays - 1);
  const since = new Date(now.getTime() - adminConfig.chartDays * 86_400_000).toISOString();

  const [daily, counts, models] = await Promise.all([
    db.rpc("admin_daily_stats", { p_from: first, p_to: today }),
    db
      .rpc("admin_totals", {
        p_now: now.toISOString(),
        p_stuck_minutes: adminConfig.stuckAfterMinutes,
      })
      .single(),
    db.rpc("admin_model_stats", { p_since: since }),
  ]);
  if (daily.error) throw new Error(`Couldn't read the daily numbers: ${daily.error.message}`);
  if (counts.error) throw new Error(`Couldn't read the totals: ${counts.error.message}`);
  if (models.error) throw new Error(`Couldn't read the model numbers: ${models.error.message}`);

  const days: DailyStats[] = daily.data.map((row) => ({
    ...row,
    provider_cost_usd: Number(row.provider_cost_usd),
  }));
  return {
    today,
    days,
    periods: periodTotals(days, today, adminConfig.usdToInr),
    counts: counts.data,
    models: models.data.map((row) => ({
      ...row,
      costInr: Number(row.cost_usd) * adminConfig.usdToInr,
      failureRatePercent: percent(row.failed, row.finished),
    })),
  };
}
