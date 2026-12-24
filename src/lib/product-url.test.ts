import { describe, expect, it } from "vitest";
import { normalizeProductUrl } from "./product-url";

describe("normalizeProductUrl", () => {
  it("adds https:// and keeps the path", () => {
    expect(normalizeProductUrl("  myshop.in/p/1 ")).toBe("https://myshop.in/p/1");
    expect(normalizeProductUrl("http://myshop.in")).toBe("http://myshop.in");
  });

  it("refuses empty text, other protocols and hosts without a domain", () => {
    expect(normalizeProductUrl("")).toBeNull();
    expect(normalizeProductUrl("ftp://myshop.in")).toBeNull();
    expect(normalizeProductUrl("https://localhost/p")).toBeNull();
    expect(normalizeProductUrl("not a link")).toBeNull();
  });
});

describe("normalizeProductUrl edge cases", () => {
  it("drops tabs and line breaks, keeps query strings", () => {
    expect(normalizeProductUrl("https://my\nshop.in/p?id=1")).toBe("https://myshop.in/p?id=1");
    expect(normalizeProductUrl("HTTPS://MyShop.in/P")).toBe("HTTPS://MyShop.in/P");
  });

  it("refuses IP addresses and one-letter top-level domains", () => {
    expect(normalizeProductUrl("http://192.168.1.1/p")).toBeNull();
    expect(normalizeProductUrl("myshop.x")).toBeNull();
  });
});
