import { beforeEach, describe, expect, it, vi } from "vitest";

// product-import.ts with the network (safeFetch) and R2 replaced by stand-ins.

vi.mock("server-only", () => ({}));

const net = vi.hoisted(() => ({
  /** address → page text / bytes, or an error code to throw */
  answers: new Map<string, string | Uint8Array | { error: string; status?: number }>(),
  requested: [] as string[],
  uploaded: [] as { key: string; contentType: string; aiGenerated: boolean }[],
}));

vi.mock("@/server/safe-fetch", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/safe-fetch")>();
  return {
    ...real,
    safeFetch: async (url: string) => {
      net.requested.push(url);
      const answer = net.answers.get(url);
      if (answer === undefined) throw new real.SafeFetchError("not found", "HTTP_ERROR", 404);
      if (typeof answer === "object" && "error" in answer) {
        throw new real.SafeFetchError(answer.error, answer.error as never, answer.status);
      }
      const body = Buffer.from(answer);
      return { url, status: 200, contentType: null, body, text: () => body.toString("utf8") };
    },
  };
});
vi.mock("@/lib/r2", () => ({
  uploadBuffer: async (
    key: string,
    _body: Uint8Array,
    options: { contentType: string; aiGenerated: boolean },
  ) => {
    net.uploaded.push({ key, ...options });
    return { key, url: `https://cdn/${key}` };
  },
}));

const { readProductPage, copyImagesToR2 } = await import("./product-import");

const WS = "11111111-1111-4111-8111-111111111111";
const PAGE = "https://glowlabs.in/products/serum";
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new Array(4000).fill(1)]);

beforeEach(() => {
  net.answers.clear();
  net.requested = [];
  net.uploaded = [];
});

describe("readProductPage", () => {
  it("reads the page and Shopify's JSON together and merges them", async () => {
    net.answers.set(
      PAGE,
      '<meta property="og:title" content="Serum"><meta property="og:price:currency" content="INR">',
    );
    net.answers.set(
      `${PAGE}.json`,
      JSON.stringify({
        product: { title: "Vitamin C Serum", vendor: "Glow Labs", variants: [{ price: "599.00" }] },
      }),
    );
    const product = await readProductPage(PAGE);
    expect(net.requested.sort()).toEqual([PAGE, `${PAGE}.json`]);
    expect(product).toMatchObject({
      title: "Vitamin C Serum",
      brand: "Glow Labs",
      price: 599,
      currency: "INR",
    });
    expect(product.sources).toEqual(["shopify", "open-graph"]);
  });

  it("still works from Shopify's JSON when the page itself is blocked", async () => {
    net.answers.set(PAGE, { error: "HTTP_ERROR", status: 403 });
    net.answers.set(`${PAGE}.json`, JSON.stringify({ product: { title: "Vitamin C Serum" } }));
    expect((await readProductPage(PAGE)).title).toBe("Vitamin C Serum");
  });

  it("throws the page's problem when nothing could be read", async () => {
    net.answers.set("https://www.amazon.in/dp/B01", { error: "HTTP_ERROR", status: 503 });
    await expect(readProductPage("https://www.amazon.in/dp/B01")).rejects.toMatchObject({
      code: "HTTP_ERROR",
      status: 503,
    });
    expect(net.requested).toEqual(["https://www.amazon.in/dp/B01"]); // no Shopify JSON for Amazon
  });

  it("refuses internal addresses before any request", async () => {
    await expect(readProductPage("http://127.0.0.1/products/x")).rejects.toMatchObject({
      code: "BLOCKED",
    });
    expect(net.requested).toEqual([]);
  });
});

describe("copyImagesToR2", () => {
  it("saves real photos as this workspace's product photos, in order, not AI-labelled", async () => {
    net.answers.set("https://cdn/a.jpg", jpeg);
    net.answers.set("https://cdn/b.jpg", jpeg);
    const photos = await copyImagesToR2(WS, ["https://cdn/a.jpg", "https://cdn/b.jpg"]);
    expect(photos.map((photo) => photo.sourceUrl)).toEqual([
      "https://cdn/a.jpg",
      "https://cdn/b.jpg",
    ]);
    expect(photos[0].key).toMatch(new RegExp(`^workspaces/${WS}/products/[0-9a-f-]{36}\\.jpg$`));
    expect(net.uploaded[0]).toMatchObject({ contentType: "image/jpeg", aiGenerated: false });
  });

  it("skips failures, non-photos (SVG, HTML) and tiny icons", async () => {
    net.answers.set("https://cdn/good.jpg", jpeg);
    net.answers.set("https://cdn/logo.svg", "<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    net.answers.set("https://cdn/pixel.jpg", new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2]));
    const photos = await copyImagesToR2(WS, [
      "https://cdn/missing.jpg",
      "https://cdn/logo.svg",
      "https://cdn/pixel.jpg",
      "https://cdn/good.jpg",
    ]);
    expect(photos.map((photo) => photo.sourceUrl)).toEqual(["https://cdn/good.jpg"]);
  });

  it("copies at most 8 photos", async () => {
    const urls = Array.from({ length: 12 }, (_, index) => `https://cdn/${index}.jpg`);
    urls.forEach((url) => net.answers.set(url, jpeg));
    expect(await copyImagesToR2(WS, urls)).toHaveLength(8);
  });
});
