import { describe, expect, it } from "vitest";
import { consentCookie } from "@config/analytics";
import { consentCookieLine, parseConsent } from "./consent";

describe("parseConsent", () => {
  it("reads only the two answers", () => {
    expect(parseConsent("granted")).toBe("granted");
    expect(parseConsent("denied")).toBe("denied");
    expect(parseConsent("yes")).toBeNull();
    expect(parseConsent("")).toBeNull();
    expect(parseConsent(undefined)).toBeNull();
  });
});

describe("consentCookieLine", () => {
  it("keeps the answer for the whole site, for maxAgeDays", () => {
    const line = consentCookieLine("granted", true);
    expect(line).toBe(
      `${consentCookie.name}=granted; Path=/; Max-Age=${consentCookie.maxAgeDays * 86400}; SameSite=Lax; Secure`,
    );
    // http://localhost can't keep Secure cookies
    expect(consentCookieLine("denied", false)).not.toContain("Secure");
  });
});
