import { z } from "zod";
import { ledgerHistory, ledgerKinds, ledgerRanges, type LedgerKindId } from "@config/billing";
import { creditValidity } from "@config/pricing";

// Billing rules without network: billing periods, when credits expire, which credits expire
// next, and the credit-history filters. Used by src/server/billing, /app/billing and tests.

/** `date` + `months` calendar months; a day that doesn't exist becomes the month's last day
 * (31 Jan + 1 month = 28 / 29 Feb). */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

/**
 * The month a plan payment covers. Paying again for the same plan before the current month
 * ends adds the next month after it; otherwise (new plan, a change of plan, or paying after
 * the month ended) the month starts now.
 */
export function planPeriod(
  current: { planId: string; periodEnd: Date | null } | null,
  planId: string,
  now: Date,
): { start: Date; end: Date } {
  const start =
    current && current.planId === planId && current.periodEnd && current.periodEnd > now
      ? current.periodEnd
      : now;
  return { start, end: addMonths(start, 1) };
}

/** Plan credits stay for their month + the rollover months. */
export const planCreditsExpireAt = (periodEnd: Date) =>
  addMonths(periodEnd, creditValidity.planRolloverMonths);

/** Top-up packs last `creditValidity.topUpMonths`. */
export const topUpCreditsExpireAt = (now: Date) => addMonths(now, creditValidity.topUpMonths);

export type CreditLot = { amount: number; expiresAt: string | null };

/**
 * How many credits of the balance expire when, oldest first. Spending uses the credits that
 * expire first, so the newest batches are the ones still left. `lots` = credit batches still
 * valid (positive trial / top-up / bonus rows, not yet expired).
 */
export function creditSchedule(
  balance: number,
  lots: CreditLot[],
): { expiresAt: string; credits: number }[] {
  const sorted = [...lots].sort((a, b) => {
    if (a.expiresAt === b.expiresAt) return 0;
    if (a.expiresAt === null) return 1;
    if (b.expiresAt === null) return -1;
    return a.expiresAt < b.expiresAt ? -1 : 1;
  });
  const total = sorted.reduce((sum, lot) => sum + lot.amount, 0);
  let spent = Math.max(0, total - Math.max(0, balance));
  const schedule = new Map<string, number>();
  for (const lot of sorted) {
    const used = Math.min(spent, lot.amount);
    spent -= used;
    const left = lot.amount - used;
    if (lot.expiresAt && left > 0) {
      schedule.set(lot.expiresAt, (schedule.get(lot.expiresAt) ?? 0) + left);
    }
  }
  return [...schedule].map(([expiresAt, credits]) => ({ expiresAt, credits }));
}

/** ₹1,999 → 199900 paise; $29 → 2900 cents. */
export const toMinorUnits = (amount: number) => Math.round(amount * 100);

/** A wa.me link that opens WhatsApp with the message typed in (null without a number). */
export function whatsappLink(number: string, message: string): string | null {
  const digits = number.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
}

// ---------- credit history filters (/app/billing?kind=…&range=…&page=…) ----------

const ids = <T extends readonly { id: string }[]>(items: T) =>
  items.map((item) => item.id) as [T[number]["id"], ...T[number]["id"][]];

export const ledgerFiltersSchema = z.object({
  kind: z.enum(ids(ledgerKinds)).catch("all"),
  range: z.enum(ids(ledgerRanges)).catch("90d"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type LedgerFilters = z.output<typeof ledgerFiltersSchema>;

/** The filters in the page's search params; anything odd falls back to the default. */
export function readLedgerFilters(
  params: Record<string, string | string[] | undefined>,
): LedgerFilters {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  return ledgerFiltersSchema.parse({
    kind: first(params.kind),
    range: first(params.range),
    page: first(params.page),
  });
}

/** The address query for filters (defaults left out): "kind=spent&page=2". */
export function ledgerFiltersQuery(filters: Partial<LedgerFilters>): string {
  const query = new URLSearchParams();
  if (filters.kind && filters.kind !== "all") query.set("kind", filters.kind);
  if (filters.range && filters.range !== "90d") query.set("range", filters.range);
  if (filters.page && filters.page > 1) query.set("page", String(filters.page));
  return query.toString();
}

/** The ledger row types of a filter kind (null = all). */
export function ledgerTypes(kind: LedgerKindId) {
  return ledgerKinds.find((item) => item.id === kind)?.types ?? null;
}

/** Rows to skip and take for a page. */
export const ledgerPage = (page: number) => ({
  from: (page - 1) * ledgerHistory.pageSize,
  to: page * ledgerHistory.pageSize - 1,
});
