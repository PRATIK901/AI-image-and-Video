import { describe, expect, it } from "vitest";
import { emailDomain, isDisposableEmail, normalizeEmail } from "./email-rules";

describe("email rules", () => {
  it("spots disposable inboxes, also on subdomains", () => {
    expect(isDisposableEmail("test@mailinator.com")).toBe(true);
    expect(isDisposableEmail("test@inbox.mailinator.com")).toBe(true);
    expect(isDisposableEmail("Test@10MinuteMail.com")).toBe(true);
    expect(isDisposableEmail("founder@gmail.com")).toBe(false);
    expect(isDisposableEmail("hello@glowlabs.in")).toBe(false);
    expect(isDisposableEmail("no-at-sign")).toBe(false);
  });

  it("finds the domain", () => {
    expect(emailDomain("A@Brand.COM ")).toBe("brand.com");
    expect(emailDomain("nothing")).toBe("");
  });

  it("writes one mailbox one way (Gmail dots, +tags, googlemail, case)", () => {
    expect(normalizeEmail(" Priya.Shah+ads@GMail.com")).toBe("priyashah@gmail.com");
    expect(normalizeEmail("priyashah@googlemail.com")).toBe("priyashah@gmail.com");
    expect(normalizeEmail("priya.shah+test@brand.in")).toBe("priya.shah@brand.in");
    expect(normalizeEmail("hello@brand.in")).toBe("hello@brand.in");
  });
});
