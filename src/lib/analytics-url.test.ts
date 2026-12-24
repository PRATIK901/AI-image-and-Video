import { describe, expect, it } from "vitest";
import { cleanUrl, cleanUrlProperties } from "./analytics-url";

describe("cleanUrl", () => {
  it("keeps campaign tags and drops everything else in the query", () => {
    expect(
      cleanUrl(
        "https://site.test/login?next=%2Fapp&code=123456&email=a%40b.in&utm_source=ig&plan=growth#top",
      ),
    ).toBe("https://site.test/login?utm_source=ig&plan=growth");
  });

  it("keeps addresses without a query as they are", () => {
    expect(cleanUrl("https://site.test/pricing")).toBe("https://site.test/pricing");
  });

  it("cuts the query off anything that isn't a full address", () => {
    expect(cleanUrl("/app/products?url=https://shop.test/x")).toBe("/app/products");
  });
});

describe("cleanUrlProperties", () => {
  it("cleans every address in the event, also inside the person fields", () => {
    const at = new Date("2026-12-24T10:00:00Z");
    expect(
      cleanUrlProperties({
        event: "$pageview",
        timestamp: at,
        properties: {
          $current_url: "https://site.test/app?url=https://shop.test/p",
          $session_entry_url: "https://site.test/login?email=a%40b.in&utm_source=ig",
          $referrer: "https://mail.test/inbox?token=abc",
          $pathname: "/app",
          tier: "hd",
          versions: 2,
          list: ["https://site.test/?code=1"],
        },
        $set_once: { $initial_current_url: "https://site.test/?next=%2Fapp" },
      }),
    ).toEqual({
      event: "$pageview",
      timestamp: at,
      properties: {
        $current_url: "https://site.test/app",
        $session_entry_url: "https://site.test/login?utm_source=ig",
        $referrer: "https://mail.test/inbox",
        $pathname: "/app",
        tier: "hd",
        versions: 2,
        list: ["https://site.test/"],
      },
      $set_once: { $initial_current_url: "https://site.test/" },
    });
  });
});
