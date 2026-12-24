import { describe, expect, it } from "vitest";
import { changelog, type ChangelogEntry } from "@config/changelog";
import {
  endOfIndiaDay,
  feedbackSchema,
  inviteCodeSchema,
  inviteErrorMessage,
  newReferralCode,
  normalizeInviteCode,
  normalizeReferralCode,
  unseenEntries,
} from "./beta";

const entry = (id: string, date: string): ChangelogEntry => ({
  id,
  date,
  title: id,
  summary: "",
  items: [],
  tag: "new",
});
// newest first, like config/changelog.ts
const entries = [entry("c", "2027-01-20"), entry("b", "2027-01-10"), entry("a", "2026-12-20")];

describe("invite and referral codes", () => {
  it("accepts invite codes in any case and spacing", () => {
    expect(normalizeInviteCode("  beta-diwali ")).toBe("BETA-DIWALI");
    expect(normalizeInviteCode("abc")).toBeNull();
    expect(normalizeInviteCode("-BETA")).toBeNull();
    expect(normalizeInviteCode("BETA DIWALI")).toBeNull();
    expect(normalizeInviteCode(42)).toBeNull();
  });

  it("makes referral codes from the safe alphabet only", () => {
    const code = newReferralCode(() => Uint8Array.from([0, 1, 2, 31, 32, 255, 100, 7]));
    expect(code).toHaveLength(8);
    expect(code).toMatch(/^[abcdefghijkmnpqrstuvwxyz23456789]+$/);
    expect(normalizeReferralCode(code.toUpperCase())).toBe(code);
    expect(normalizeReferralCode("k7x2")).toBeNull();
    expect(normalizeReferralCode("bad/code")).toBeNull();
  });

  it("checks the admin's new code", () => {
    const parsed = inviteCodeSchema.parse({
      code: " beta-1 ",
      credits: "400",
      maxUses: "50",
      expiresOn: "",
      note: " ",
    });
    expect(parsed).toEqual({
      code: "BETA-1",
      credits: 400,
      maxUses: 50,
      expiresOn: null,
      note: null,
    });
    expect(inviteCodeSchema.safeParse({ ...parsed, credits: 0 }).success).toBe(false);
    expect(inviteCodeSchema.safeParse({ ...parsed, code: "no spaces" }).success).toBe(false);
  });

  it("ends an invite on the last day in India", () => {
    expect(endOfIndiaDay("2027-01-31")).toBe("2027-01-31T18:29:59.999Z");
  });

  it("words the database's refusals", () => {
    expect(inviteErrorMessage("INVITE_USED_UP")).toMatch(/used up/);
    expect(inviteErrorMessage("ERROR: INVITE_EXPIRED (P0001)")).toMatch(/expired/);
    expect(inviteErrorMessage("connection reset")).toBeNull();
  });
});

describe("feedback form", () => {
  it("trims the message and keeps only a path as the page", () => {
    const parsed = feedbackSchema.parse({
      message: "  The button is stuck  ",
      page: "https://evil.example/x",
      screenshotKey: null,
    });
    expect(parsed).toEqual({ message: "The button is stuck", page: null, screenshotKey: null });
    expect(
      feedbackSchema.parse({ message: "Hi there", page: "/app/ads", screenshotKey: null }).page,
    ).toBe("/app/ads");
    expect(
      feedbackSchema.safeParse({ message: "  ", page: null, screenshotKey: null }).success,
    ).toBe(false);
  });
});

describe("What's new", () => {
  it("shows what is newer than the last entry seen", () => {
    expect(unseenEntries(entries, "a", "2026-12-01").map((item) => item.id)).toEqual(["c", "b"]);
    expect(unseenEntries(entries, "c", "2026-12-01")).toEqual([]);
  });

  it("gives a new account no old news", () => {
    expect(unseenEntries(entries, null, "2027-01-15").map((item) => item.id)).toEqual(["c"]);
    // an entry from the day they joined counts as old
    expect(unseenEntries(entries, null, "2027-01-20")).toEqual([]);
  });

  it("shows at most `max` entries and nothing for an unknown id", () => {
    expect(unseenEntries(entries, null, "2026-01-01", 2).map((item) => item.id)).toEqual([
      "c",
      "b",
    ]);
    expect(unseenEntries(entries, "deleted-entry", "2026-01-01")).toEqual([]);
  });

  it("has a real, newest-first changelog", () => {
    const ids = changelog.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const dates = changelog.map((item) => item.date);
    expect([...dates].sort().reverse()).toEqual(dates);
    for (const item of changelog) {
      expect(item.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(item.items.length).toBeGreaterThan(0);
    }
  });
});
