import { describe, expect, it } from "vitest";
import { creditValidity } from "@config/pricing";
import {
  addMonths,
  creditSchedule,
  ledgerFiltersQuery,
  ledgerPage,
  ledgerTypes,
  planCreditsExpireAt,
  planPeriod,
  readLedgerFilters,
  toMinorUnits,
  topUpCreditsExpireAt,
  whatsappLink,
} from "./billing";

const at = (iso: string) => new Date(iso);

describe("addMonths", () => {
  it("adds calendar months", () => {
    expect(addMonths(at("2026-12-19T10:00:00Z"), 1).toISOString()).toBe("2027-01-19T10:00:00.000Z");
    expect(addMonths(at("2026-03-15T00:00:00Z"), 12).toISOString()).toBe(
      "2027-03-15T00:00:00.000Z",
    );
  });

  it("uses the month's last day when the day doesn't exist", () => {
    expect(addMonths(at("2027-01-31T00:00:00Z"), 1).toISOString()).toBe("2027-02-28T00:00:00.000Z");
    expect(addMonths(at("2028-01-31T00:00:00Z"), 1).toISOString()).toBe("2028-02-29T00:00:00.000Z");
  });

  it("doesn't change its input", () => {
    const date = at("2026-12-19T00:00:00Z");
    addMonths(date, 3);
    expect(date.toISOString()).toBe("2026-12-19T00:00:00.000Z");
  });
});

describe("planPeriod", () => {
  const now = at("2026-12-19T00:00:00Z");

  it("starts now without a plan", () => {
    expect(planPeriod(null, "growth", now)).toEqual({
      start: now,
      end: at("2027-01-19T00:00:00Z"),
    });
  });

  it("adds the next month when the same plan is renewed early", () => {
    const current = { planId: "growth", periodEnd: at("2026-12-25T00:00:00Z") };
    expect(planPeriod(current, "growth", now)).toEqual({
      start: at("2026-12-25T00:00:00Z"),
      end: at("2027-01-25T00:00:00Z"),
    });
  });

  it("starts now for a different plan or after the month ended", () => {
    const early = { planId: "starter", periodEnd: at("2026-12-25T00:00:00Z") };
    expect(planPeriod(early, "growth", now).start).toEqual(now);
    const late = { planId: "growth", periodEnd: at("2026-12-01T00:00:00Z") };
    expect(planPeriod(late, "growth", now).start).toEqual(now);
  });
});

describe("credit expiry dates", () => {
  it("keeps plan credits for the rollover months after the period", () => {
    expect(planCreditsExpireAt(at("2027-01-19T00:00:00Z"))).toEqual(
      addMonths(at("2027-01-19T00:00:00Z"), creditValidity.planRolloverMonths),
    );
  });

  it("keeps top-ups for topUpMonths", () => {
    expect(topUpCreditsExpireAt(at("2026-12-19T00:00:00Z"))).toEqual(
      addMonths(at("2026-12-19T00:00:00Z"), creditValidity.topUpMonths),
    );
  });
});

describe("creditSchedule", () => {
  const lots = [
    { amount: 600, expiresAt: "2027-01-02T00:00:00.000Z" }, // trial
    { amount: 2000, expiresAt: "2027-02-19T00:00:00.000Z" }, // plan
    { amount: 100, expiresAt: null }, // bonus
  ];

  it("spends the credits that expire first", () => {
    // 2,700 given, 1,900 left: the trial's 600 and 200 of the plan's were spent
    expect(creditSchedule(1900, lots)).toEqual([
      { expiresAt: "2027-02-19T00:00:00.000Z", credits: 1800 },
    ]);
  });

  it("lists every batch while nothing was spent", () => {
    expect(creditSchedule(2700, lots)).toEqual([
      { expiresAt: "2027-01-02T00:00:00.000Z", credits: 600 },
      { expiresAt: "2027-02-19T00:00:00.000Z", credits: 2000 },
    ]);
  });

  it("is empty when only credits that never expire are left, or the balance is 0", () => {
    expect(creditSchedule(50, lots)).toEqual([]);
    expect(creditSchedule(0, lots)).toEqual([]);
    expect(creditSchedule(-20, lots)).toEqual([]);
  });

  it("joins batches that expire at the same moment", () => {
    const same = [
      { amount: 500, expiresAt: "2027-06-01T00:00:00.000Z" },
      { amount: 1500, expiresAt: "2027-06-01T00:00:00.000Z" },
    ];
    expect(creditSchedule(2000, same)).toEqual([
      { expiresAt: "2027-06-01T00:00:00.000Z", credits: 2000 },
    ]);
  });
});

describe("money and links", () => {
  it("turns ₹ / $ into paise / cents", () => {
    expect(toMinorUnits(1999)).toBe(199900);
    expect(toMinorUnits(29.99)).toBe(2999);
  });

  it("builds a WhatsApp link only with a number", () => {
    expect(whatsappLink("+91 98765-43210", "Hi there & more")).toBe(
      "https://wa.me/919876543210?text=Hi%20there%20%26%20more",
    );
    expect(whatsappLink("", "Hi")).toBeNull();
  });
});

describe("ledger filters", () => {
  it("reads the address, falling back to defaults", () => {
    expect(readLedgerFilters({})).toEqual({ kind: "all", range: "90d", page: 1 });
    expect(readLedgerFilters({ kind: "spent", range: "all", page: "3" })).toEqual({
      kind: "spent",
      range: "all",
      page: 3,
    });
    expect(readLedgerFilters({ kind: "nope", range: ["30d", "1y"], page: "-2" })).toEqual({
      kind: "all",
      range: "30d",
      page: 1,
    });
  });

  it("writes only what differs from the defaults", () => {
    expect(ledgerFiltersQuery({ kind: "all", range: "90d", page: 1 })).toBe("");
    expect(ledgerFiltersQuery({ kind: "expired", range: "1y", page: 2 })).toBe(
      "kind=expired&range=1y&page=2",
    );
  });

  it("maps kinds to ledger row types", () => {
    expect(ledgerTypes("all")).toBeNull();
    expect(ledgerTypes("spent")).toEqual(["reserve", "commit"]);
    expect(ledgerTypes("expired")).toEqual(["expire"]);
  });

  it("pages by the page size", () => {
    expect(ledgerPage(1)).toEqual({ from: 0, to: 24 });
    expect(ledgerPage(3)).toEqual({ from: 50, to: 74 });
  });
});
