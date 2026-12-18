import { describe, expect, it } from "vitest";
import {
  absoluteImageUrl,
  decodeEntities,
  extractFromHtml,
  extractFromShopifyJson,
  extractPartsFromHtml,
  htmlToText,
  mergeProducts,
  parseCurrency,
  parsePrice,
  shopifyJsonUrl,
} from "./product-extract";

// Small copies of real page shapes (Shopify, WooCommerce, Flipkart, Amazon, plain OpenGraph).

const SHOPIFY_PAGE = "https://glowlabs.in/products/vitamin-c-serum?variant=123";

const shopifyJson = {
  product: {
    title: "Vitamin C Serum &amp; Glow Drops",
    body_html:
      "<p>Brightening serum with <strong>10% vitamin C</strong>.</p><ul><li>30 ml</li></ul>",
    vendor: "Glow Labs",
    variants: [{ price: "599.00" }, { price: "999.00" }],
    images: [
      { src: "https://cdn.shopify.com/s/files/1/serum-front.jpg?v=1" },
      { src: "//glowlabs.in/cdn/shop/files/serum-back.png" },
    ],
  },
};

const shopifyHtml = `<!doctype html><html><head>
<title>Vitamin C Serum – Glow Labs</title>
<meta property="og:site_name" content="Glow Labs">
<meta property="og:title" content="Vitamin C Serum">
<meta property="og:image" content="https://cdn.shopify.com/s/files/1/serum-front.jpg?v=2">
<meta property="og:price:amount" content="599.00">
<meta property="og:price:currency" content="INR">
</head><body></body></html>`;

const wooHtml = `<html><head>
<script type="application/ld+json" class="yoast-schema-graph">{"@context":"https://schema.org","@graph":[
  {"@type":"WebPage","name":"Masala Chai – Chai Co"},
  {"@type":"Product","name":"Masala Chai 250 g","description":"Strong &amp; spicy &lt;b&gt;Assam&lt;/b&gt; chai.",
   "brand":{"@type":"Brand","name":"Chai Co"},
   "image":[{"@type":"ImageObject","url":"/wp-content/uploads/chai-1.jpg"},"https://chaico.in/wp-content/uploads/chai-2.jpg"],
   "offers":[{"@type":"Offer","priceSpecification":[{"price":"349.00","priceCurrency":"INR"}]}]}
]}</script>
<meta property="og:title" content="Masala Chai – Chai Co">
</head></html>`;

const flipkartHtml = `<html><head>
<meta property="og:site_name" content="Flipkart.com">
<meta property="og:image" content="https://rukminim2.flixcart.com/image/shoe-og.jpeg">
<script id="jsonLD" type="application/ld+json">[{"@context":"http://schema.org","@type":"Product","name":"SPARX Running Shoes For Men",
"image":"https://rukminim2.flixcart.com/image/shoe.jpeg","brand":{"@type":"Brand","name":"SPARX"},
"offers":{"@type":"Offer","price":1299,"priceCurrency":"INR"}}]</script>
</head></html>`;

const amazonHtml = `<html><head><title>Amazon.in: Boat Rockerz 450</title>
<meta property="og:site_name" content="Amazon.in"></head><body>
<span id="productTitle" class="a-size-large">   boAt Rockerz 450 Bluetooth Headphones   </span>
<a id="bylineInfo" href="/stores/boAt">Visit the boAt Store</a>
<div id="corePrice_desktop"><span class="a-price aok-align-center" data-a-size="xl"><span class="a-offscreen">₹1,499.00</span></span></div>
<div id="feature-bullets"><ul><li><span>40 hours of playback</span></li><li><span>Soft padded ear cushions</span></li></ul></div>
<img id="landingImage" data-old-hires="https://m.media-amazon.com/images/I/rockerz-big.jpg"
 data-a-dynamic-image="{&quot;https://m.media-amazon.com/images/I/rockerz-500.jpg&quot;:[500,500]}">
<script>var data = {"colorImages":{"initial":[{"hiRes":"https://m.media-amazon.com/images/I/rockerz-hires.jpg"}]}};</script>
</body></html>`;

describe("text helpers", () => {
  it("decodes HTML entities", () => {
    expect(
      decodeEntities("Tea &amp; Biscuits &#8377;99 &#x2014; &quot;fresh&quot; &unknown;"),
    ).toBe('Tea & Biscuits ₹99 — "fresh" &unknown;');
  });

  it("turns HTML into plain text without scripts", () => {
    expect(
      htmlToText(
        "<p>Hello <b>there</b></p><script>alert(1)</script><ul><li>One</li><li>Two</li></ul>",
      ),
    ).toBe("Hello there\n• One\n• Two");
  });

  it.each([
    ["₹1,299.00", 1299],
    ["Rs. 1,299", 1299],
    ["1,49,999", 149999],
    ["$29.5", 29.5],
    ["12,50 €", 12.5],
    ["1.299,00", 1299],
    ["₹499 - ₹999", 499],
    [349, 349],
    ["free", null],
    [-5, null],
  ])("parsePrice(%j) = %j", (input, expected) => {
    expect(parsePrice(input)).toBe(expected);
  });

  it.each([
    ["inr", "INR"],
    ["₹ 499", "INR"],
    ["Rs. 499", "INR"],
    ["$29", "USD"],
    ["€12", "EUR"],
    ["AED 49", "AED"],
    ["dollars", null],
  ])("parseCurrency(%j) = %j", (input, expected) => {
    expect(parseCurrency(input)).toBe(expected);
  });

  it("makes image addresses absolute and refuses other kinds", () => {
    expect(absoluteImageUrl("/img/a.jpg", "https://shop.in/p/1")).toBe("https://shop.in/img/a.jpg");
    expect(absoluteImageUrl("//cdn.shop.in/a.jpg", "https://shop.in/p/1")).toBe(
      "https://cdn.shop.in/a.jpg",
    );
    expect(absoluteImageUrl("data:image/png;base64,AAAA", "https://shop.in/")).toBeNull();
    expect(absoluteImageUrl("javascript:alert(1)", "https://shop.in/")).toBeNull();
    expect(absoluteImageUrl("https://cdn.shopify.com/a.jpg?v=1", "https://shop.in/")).toBe(
      "https://cdn.shopify.com/a.jpg?v=1&width=1600",
    );
  });
});

describe("shopifyJsonUrl", () => {
  it.each([
    [SHOPIFY_PAGE, "https://glowlabs.in/products/vitamin-c-serum.json"],
    [
      "https://glowlabs.in/collections/face/products/serum/",
      "https://glowlabs.in/collections/face/products/serum.json",
    ],
    ["https://glowlabs.in/en-in/products/serum", "https://glowlabs.in/en-in/products/serum.json"],
    ["https://glowlabs.in/products/serum.json", null],
    ["https://www.amazon.in/dp/B0B1234", null],
  ])("%s → %s", (page, expected) => {
    expect(shopifyJsonUrl(page)).toBe(expected);
  });
});

describe("extracting products", () => {
  it("Shopify: JSON for the details and photos, the page for the currency", () => {
    const product = mergeProducts([
      extractFromShopifyJson(shopifyJson, SHOPIFY_PAGE),
      ...extractPartsFromHtml(shopifyHtml, SHOPIFY_PAGE),
    ]);
    expect(product).toEqual({
      title: "Vitamin C Serum & Glow Drops",
      description: "Brightening serum with 10% vitamin C .\n• 30 ml",
      price: 599,
      currency: "INR",
      brand: "Glow Labs",
      images: [
        "https://cdn.shopify.com/s/files/1/serum-front.jpg?v=1&width=1600",
        "https://glowlabs.in/cdn/shop/files/serum-back.png?width=1600",
      ],
      sources: ["shopify", "open-graph", "html"],
    });
  });

  it("ignores JSON that isn't a Shopify product", () => {
    expect(extractFromShopifyJson({ error: "Not found" }, SHOPIFY_PAGE)).toBeNull();
  });

  it("WooCommerce: Product inside a JSON-LD @graph, with priceSpecification", () => {
    const product = extractFromHtml(wooHtml, "https://chaico.in/product/masala-chai/");
    expect(product).toMatchObject({
      title: "Masala Chai 250 g",
      description: "Strong & spicy Assam chai.",
      brand: "Chai Co",
      price: 349,
      currency: "INR",
      images: [
        "https://chaico.in/wp-content/uploads/chai-1.jpg",
        "https://chaico.in/wp-content/uploads/chai-2.jpg",
      ],
    });
    expect(product.sources[0]).toBe("json-ld");
  });

  it("Flipkart: JSON-LD in a list; the store name isn't taken as the brand", () => {
    const product = extractFromHtml(flipkartHtml, "https://www.flipkart.com/sparx/p/itm123");
    expect(product).toMatchObject({
      title: "SPARX Running Shoes For Men",
      brand: "SPARX",
      price: 1299,
      currency: "INR",
    });
    expect(product.images).toEqual([
      "https://rukminim2.flixcart.com/image/shoe.jpeg",
      "https://rukminim2.flixcart.com/image/shoe-og.jpeg",
    ]);
  });

  it("Amazon: title, brand, price, bullets and large photos from its own markup", () => {
    const product = extractFromHtml(amazonHtml, "https://www.amazon.in/dp/B07PR1CL3S");
    expect(product).toMatchObject({
      title: "boAt Rockerz 450 Bluetooth Headphones",
      brand: "boAt",
      price: 1499,
      currency: "INR",
      description: "• 40 hours of playback\n• Soft padded ear cushions",
    });
    expect(product.images).toEqual([
      "https://m.media-amazon.com/images/I/rockerz-hires.jpg",
      "https://m.media-amazon.com/images/I/rockerz-500.jpg",
      "https://m.media-amazon.com/images/I/rockerz-big.jpg",
    ]);
    expect(product.sources).toContain("amazon");
  });

  it("Amazon: never takes a sponsored product's price when the main price is missing", () => {
    const html = `<span id="productTitle">boAt Rockerz 450</span>
      <div id="corePrice_desktop"><span class="a-offscreen">null</span></div>
      <div id="sp_detail"><span class="a-price apex-price-to-pay-value"><span class="a-offscreen">₹265.00</span></span></div>`;
    const product = extractFromHtml(html, "https://www.amazon.in/dp/B07PR1CL3S");
    expect(product).toMatchObject({ title: "boAt Rockerz 450", price: null, currency: "INR" });
  });

  it("only a <title> (e.g. a bot-check page) is marked as html-only", () => {
    const product = extractFromHtml("<title>Just a moment...</title>", "https://shop.in/p/1");
    expect(product.title).toBe("Just a moment...");
    expect(product.sources).toEqual(["html"]);
  });

  it("skips broken JSON-LD and still reads OpenGraph", () => {
    const html = `<script type="application/ld+json">{ broken </script>
      <meta property="og:title" content="Kurta Set"><meta property="product:price:amount" content="1,899">
      <meta property="product:price:currency" content="INR"><meta name="twitter:image" content="/kurta.jpg">`;
    expect(extractFromHtml(html, "https://shop.in/kurta")).toMatchObject({
      title: "Kurta Set",
      price: 1899,
      currency: "INR",
      images: ["https://shop.in/kurta.jpg"],
      sources: ["open-graph"],
    });
  });
});
