import { describe, expect, it } from "vitest";
import { indiaDayOfMonth, periodNumber, previousIndiaMonth } from "./email-dates";

describe("email dates (India time)", () => {
  it("knows the day of the month in India", () => {
    // 31 Dec 20:00 UTC = 1 Jan 01:30 in India
    expect(indiaDayOfMonth(new Date("2026-12-31T20:00:00Z"))).toBe(1);
    expect(indiaDayOfMonth(new Date("2026-12-31T10:00:00Z"))).toBe(31);
  });

  it("gives last month's start and end as instants", () => {
    const month = previousIndiaMonth(new Date("2027-01-01T03:30:00Z"));
    expect(month.label).toBe("December 2026");
    expect(month.key).toBe("2026-12");
    expect(month.from.toISOString()).toBe("2026-11-30T18:30:00.000Z"); // 1 Dec 00:00 IST
    expect(month.to.toISOString()).toBe("2026-12-31T18:30:00.000Z"); // 1 Jan 00:00 IST
  });

  it("goes back across a year and early in the morning", () => {
    // 1 Feb 00:10 in India is still 31 Jan in UTC
    expect(previousIndiaMonth(new Date("2027-01-31T18:40:00Z")).key).toBe("2027-01");
    expect(previousIndiaMonth(new Date("2027-01-15T00:00:00Z")).key).toBe("2026-12");
  });

  it("changes the period number every N days", () => {
    const day = 86_400_000;
    const start = new Date(periodNumber(new Date("2026-12-19T00:00:00Z"), 7) * 7 * day);
    expect(periodNumber(new Date(start.getTime() + 6 * day), 7)).toBe(periodNumber(start, 7));
    expect(periodNumber(new Date(start.getTime() + 7 * day), 7)).toBe(periodNumber(start, 7) + 1);
  });
});
