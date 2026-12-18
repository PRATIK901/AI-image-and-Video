import { productLimits } from "@config/products";

// Reads product details out of a product page (no network here: see src/server/product-import.ts).
//
// Sources, best first:
//   shopify     /products/<handle>.json of a Shopify store (title, description, vendor, prices, photos)
//   json-ld     <script type="application/ld+json"> Product data (WooCommerce, Flipkart, most shops)
//   amazon      Amazon's own page markup (#productTitle, image data, price)
//   open-graph  <meta property="og:…">, product:price:… and twitter:… tags
//   html        <meta name="description"> and <title>, as a last resort
// mergeProducts() takes each field from the best source that has it.

export type ExtractSource = "shopify" | "json-ld" | "amazon" | "open-graph" | "html";

export type ExtractedProduct = {
  title: string | null;
  description: string | null;
  price: number | null;
  /** 3-letter code, e.g. "INR". */
  currency: string | null;
  brand: string | null;
  /** Absolute http(s) image addresses, best first, no duplicates. */
  images: string[];
  /** Which sources gave something. */
  sources: ExtractSource[];
};

/** What one source found; merge parts with mergeProducts(). */
export type ProductPart = Partial<Omit<ExtractedProduct, "sources">> & { source: ExtractSource };
type Part = ProductPart;

// ---------------------------------------------------------------------------
// Small text helpers
// ---------------------------------------------------------------------------

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  trade: "™",
  reg: "®",
  copy: "©",
};

/** "&amp;" → "&", "&#8377;" → "₹". Unknown names are left as they are. */
export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const number =
        code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

/**
 * HTML → plain text: no tags, scripts or styles; paragraphs and list items on their own lines.
 * Some shops escape their HTML twice ("&lt;b&gt;"): tags that appear after decoding go too.
 */
export function htmlToText(html: string): string {
  const text = stripTags(html);
  return /<\/?[a-z][^>]*>/i.test(text) ? stripTags(text) : text;
}

function stripTags(html: string) {
  const text = html
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\b[^>]*>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<[^>]+>/g, " ");
  return decodeEntities(text)
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

const clean = (value: unknown, max: number) => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = htmlToText(String(value)).replace(/\n/g, " ").trim();
  return text ? text.slice(0, max).trim() : null;
};

const cleanDescription = (value: unknown) => {
  if (typeof value !== "string") return null;
  const text = htmlToText(value).trim();
  return text ? text.slice(0, productLimits.description).trim() : null;
};

/** "₹1,299.00", "Rs. 1,299", "1299", 12.5, "12,50" → a number; null if there is none. */
export function parsePrice(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : null;
  }
  if (typeof value !== "string") return null;
  const token = /\d[\d.,]*/.exec(value.replace(/\s/g, ""))?.[0].replace(/[.,]+$/, "");
  if (!token) return null;

  const lastDot = token.lastIndexOf(".");
  const lastComma = token.lastIndexOf(",");
  let decimal: "." | "," | null = null;
  if (lastDot >= 0 && lastComma >= 0) decimal = lastDot > lastComma ? "." : ",";
  else if (lastComma >= 0)
    decimal = /,\d{1,2}$/.test(token) ? "," : null; // "12,50" vs "1,299"
  else if (lastDot >= 0) decimal = (token.match(/\./g) ?? []).length > 1 ? null : "."; // "1.299.000"

  const [whole, fraction = ""] = decimal ? splitLast(token, decimal) : [token];
  const number = Number(`${whole.replace(/[.,]/g, "")}.${fraction || "0"}`);
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : null;
}

function splitLast(text: string, separator: string): [string, string] {
  const index = text.lastIndexOf(separator);
  return [text.slice(0, index), text.slice(index + 1)];
}

const SYMBOLS: [RegExp, string][] = [
  [/₹|\brs\.?(?=\s*\d)|\binr\b/i, "INR"],
  [/€|\beur\b/i, "EUR"],
  [/£|\bgbp\b/i, "GBP"],
  [/\baed\b|د\.إ/i, "AED"],
  [/\$/, "USD"],
];

/** "INR" / "inr" / "₹ 499" / "$29" → a 3-letter code, or null. */
export function parseCurrency(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (/^[a-z]{3}$/i.test(text)) return text.toUpperCase();
  return SYMBOLS.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}

/** An absolute http(s) address for an image found on `pageUrl`, or null. */
export function absoluteImageUrl(value: unknown, pageUrl: string): string | null {
  if (typeof value !== "string") return null;
  const raw = decodeEntities(value.trim());
  if (!raw || raw.startsWith("data:")) return null;
  try {
    const url = new URL(raw, pageUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    // Shopify's image CDN can resize: ask for a large but sensible size.
    if (
      (url.hostname === "cdn.shopify.com" || url.pathname.includes("/cdn/shop/")) &&
      !url.searchParams.has("width")
    ) {
      url.searchParams.set("width", "1600");
    }
    return url.toString();
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Reading the HTML
// ---------------------------------------------------------------------------

/** name → value of a tag's attributes (names in lower case, values decoded). */
export function parseAttributes(tag: string) {
  const attributes: Record<string, string> = {};
  const pattern = /([^\s=/<>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g;
  for (const match of tag.replace(/^<\w+|\/?>$/g, "").matchAll(pattern)) {
    attributes[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return attributes;
}

/** All <meta> tags as "og:title" → ["…"], keyed by property, name or itemprop (lower case). */
function readMeta(html: string) {
  const meta = new Map<string, string[]>();
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = parseAttributes(tag);
    const key = (attributes.property ?? attributes.name ?? attributes.itemprop)?.toLowerCase();
    const content = attributes.content;
    if (!key || content === undefined || !content.trim()) continue;
    meta.set(key, [...(meta.get(key) ?? []), content.trim()]);
  }
  return meta;
}

/** The JSON inside every <script type="application/ld+json"> (broken ones are skipped). */
function readJsonLd(html: string): unknown[] {
  const blocks: unknown[] = [];
  const pattern =
    /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script\s*>/gi;
  for (const [, raw] of html.matchAll(pattern)) {
    const text = raw
      .replace(/^\s*(<!--|<!\[CDATA\[)/, "")
      .replace(/(-->|\]\]>)\s*$/, "")
      .trim();
    for (const attempt of [text, text.replace(/[\u0000-\u001f]+/g, " ")]) {
      try {
        blocks.push(JSON.parse(attempt));
        break;
      } catch {
        // try the next way, or skip this block
      }
    }
  }
  return blocks;
}

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const asArray = (value: unknown): unknown[] =>
  value === undefined || value === null ? [] : Array.isArray(value) ? value : [value];

function typesOf(node: Json) {
  return asArray(node["@type"]).map((type) => String(type).replace(/^.*[/:]/, ""));
}

/** Every Product-like object in JSON-LD (inside @graph, arrays, mainEntity, …). */
function findProducts(node: unknown, found: Json[] = [], depth = 0): Json[] {
  if (depth > 8) return found;
  if (Array.isArray(node)) {
    for (const item of node) findProducts(item, found, depth + 1);
  } else if (isObject(node)) {
    if (
      typesOf(node).some((type) => ["Product", "ProductGroup", "IndividualProduct"].includes(type))
    ) {
      found.push(node);
    }
    for (const value of Object.values(node)) {
      if (typeof value === "object") findProducts(value, found, depth + 1);
    }
  }
  return found;
}

const nameOf = (value: unknown): unknown => {
  const first = asArray(value)[0];
  return isObject(first) ? first.name : first;
};

function imagesOf(value: unknown): unknown[] {
  return asArray(value).flatMap((item) =>
    isObject(item) ? [item.contentUrl ?? item.url] : Array.isArray(item) ? imagesOf(item) : [item],
  );
}

/** The first price + currency in `offers` (Offer, AggregateOffer, priceSpecification, lists). */
function offerOf(offers: unknown): { price: number | null; currency: string | null } {
  for (const offer of asArray(offers)) {
    if (!isObject(offer)) continue;
    const specs = asArray(offer.priceSpecification).filter(isObject);
    const price = parsePrice(offer.price ?? offer.lowPrice ?? specs[0]?.price ?? null);
    if (price === null) continue;
    return { price, currency: parseCurrency(offer.priceCurrency ?? specs[0]?.priceCurrency) };
  }
  return { price: null, currency: null };
}

function fromJsonLd(html: string, pageUrl: string): Part | null {
  const products = readJsonLd(html).flatMap((block) => findProducts(block));
  if (products.length === 0) return null;
  // Prefer the product that has a name and a price (pages also list related products).
  const product = products.find((item) => item.name && item.offers) ?? products[0];
  let offer = offerOf(product.offers);
  if (offer.price === null) {
    const variant = asArray(product.hasVariant).find(isObject); // ProductGroup
    if (variant) offer = offerOf(variant.offers);
  }
  return {
    source: "json-ld",
    title: clean(product.name, productLimits.name),
    description: cleanDescription(product.description),
    brand: clean(nameOf(product.brand ?? product.manufacturer), productLimits.brand),
    price: offer.price,
    currency: offer.currency,
    images: imagesOf(product.image).flatMap((image) => absoluteImageUrl(image, pageUrl) ?? []),
  };
}

/** Store names that aren't the product's brand. */
const MARKETPLACES =
  /amazon|flipkart|myntra|nykaa|meesho|ajio|tata ?cliq|jiomart|snapdeal|ebay|etsy/i;

function fromOpenGraph(html: string, pageUrl: string): Part {
  const meta = readMeta(html);
  const first = (...keys: string[]) => keys.map((key) => meta.get(key)?.[0]).find(Boolean) ?? null;
  const siteName = first("og:site_name");
  const ogPart: Part = {
    source: "open-graph",
    title: clean(first("og:title", "twitter:title"), productLimits.name),
    description: cleanDescription(first("og:description", "twitter:description")),
    brand: clean(
      first("product:brand", "og:brand") ??
        (siteName && !MARKETPLACES.test(siteName) ? siteName : null),
      productLimits.brand,
    ),
    price: parsePrice(first("product:price:amount", "og:price:amount", "price")),
    currency: parseCurrency(first("product:price:currency", "og:price:currency", "pricecurrency")),
    images: [
      "og:image:secure_url",
      "og:image",
      "og:image:url",
      "twitter:image",
      "twitter:image:src",
    ]
      .flatMap((key) => meta.get(key) ?? [])
      .flatMap((image) => absoluteImageUrl(image, pageUrl) ?? []),
  };
  return ogPart;
}

function fromPlainHtml(html: string): Part {
  const title = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(html)?.[1];
  return {
    source: "html",
    title: clean(title, productLimits.name),
    description: cleanDescription(readMeta(html).get("description")?.[0]),
  };
}

const isAmazon = (pageUrl: string) => /(^|\.)amazon\.[a-z.]+$/i.test(new URL(pageUrl).hostname);

/**
 * The price in Amazon's main price block only. The page also shows sponsored products with
 * their own prices; when the main block is empty (Amazon often fills it in later), null is
 * safer than another product's price.
 */
function amazonPrice(html: string) {
  const start = [
    "corePriceDisplay_desktop_feature_div",
    "corePrice_desktop",
    "corePrice_feature_div",
    "apex_desktop",
  ]
    .map((id) => html.indexOf(`id="${id}"`))
    .find((index) => index >= 0);
  if (start === undefined) return null;
  // Up to 8000 characters, stopping where sponsored or similar products begin.
  const nearby = html.slice(start, start + 8000);
  const end = nearby.search(/sp_detail|a-carousel|sims-|similarities/);
  const block = end >= 0 ? nearby.slice(0, end) : nearby;
  for (const [, text] of block.matchAll(/class=["']a-offscreen["']>([^<]+)</g)) {
    if (/\d/.test(text)) return text;
  }
  return null;
}

/** Amazon pages have no product JSON-LD; read their own markup. */
function fromAmazon(html: string, pageUrl: string): Part | null {
  if (!isAmazon(pageUrl) && !/id=["']productTitle["']/.test(html)) return null;
  const pick = (pattern: RegExp) => pattern.exec(html)?.[1] ?? null;

  const images: string[] = [];
  for (const [, url] of html.matchAll(/"hiRes"\s*:\s*"(https:[^"]+)"/g)) images.push(url);
  const dynamic = pick(/data-a-dynamic-image\s*=\s*"([^"]+)"/);
  if (dynamic) {
    try {
      images.push(...Object.keys(JSON.parse(decodeEntities(dynamic)) as Json));
    } catch {
      // ignore broken image data
    }
  }
  const oldHires = pick(/data-old-hires\s*=\s*"([^"]+)"/);
  if (oldHires) images.push(oldHires);

  const bullets = pick(/id=["']feature-bullets["'][^>]*>([\s\S]*?)<\/ul>/);
  const priceText = amazonPrice(html);
  const brand = clean(pick(/id=["']bylineInfo["'][^>]*>([\s\S]*?)<\/a>/), productLimits.brand)
    ?.replace(/^(visit the|brand:)\s*/i, "")
    .replace(/\s+store$/i, "");
  const hostCurrency = /amazon\.in$/i.test(new URL(pageUrl).hostname) ? "INR" : null;

  return {
    source: "amazon",
    title: clean(pick(/id=["']productTitle["'][^>]*>([\s\S]*?)<\/span>/), productLimits.name),
    description: bullets ? cleanDescription(bullets) : null,
    brand: brand || null,
    price: parsePrice(priceText),
    currency: parseCurrency(priceText) ?? hostCurrency,
    images: images.flatMap((image) => absoluteImageUrl(image, pageUrl) ?? []),
  };
}

/** What each source in the page's HTML found (merge them, maybe with Shopify's JSON). */
export function extractPartsFromHtml(html: string, pageUrl: string): ProductPart[] {
  return [
    fromJsonLd(html, pageUrl),
    fromAmazon(html, pageUrl),
    fromOpenGraph(html, pageUrl),
    fromPlainHtml(html),
  ].filter((part): part is Part => part !== null);
}

/** Everything the page's HTML tells us (all sources), merged. */
export const extractFromHtml = (html: string, pageUrl: string): ExtractedProduct =>
  mergeProducts(extractPartsFromHtml(html, pageUrl));

// ---------------------------------------------------------------------------
// Shopify
// ---------------------------------------------------------------------------

/**
 * Shopify shows every product as JSON at <product page>.json, also on custom domains:
 * https://shop.in/products/serum?variant=1 → https://shop.in/products/serum.json
 * (also /collections/x/products/serum and /en-in/products/serum). Null for other addresses.
 */
export function shopifyJsonUrl(pageUrl: string): string | null {
  const url = new URL(pageUrl);
  const match = /^(.*\/products\/[^/.]+)\/?$/.exec(url.pathname);
  return match ? `${url.origin}${match[1]}.json` : null;
}

/** Reads Shopify's product JSON ({ product: { title, body_html, vendor, variants, images } }). */
export function extractFromShopifyJson(json: unknown, pageUrl: string): Part | null {
  const product = isObject(json) && isObject(json.product) ? json.product : null;
  if (!product || typeof product.title !== "string") return null;
  const variant = asArray(product.variants).find(isObject);
  return {
    source: "shopify",
    title: clean(product.title, productLimits.name),
    description: cleanDescription(product.body_html),
    brand: clean(product.vendor, productLimits.brand),
    price: parsePrice(variant?.price ?? null), // shown in the store's currency, from the page
    images: asArray(product.images)
      .map((image) => (isObject(image) ? image.src : image))
      .flatMap((image) => absoluteImageUrl(image, pageUrl) ?? []),
  };
}

// ---------------------------------------------------------------------------
// Merging
// ---------------------------------------------------------------------------

const ORDER: ExtractSource[] = ["shopify", "json-ld", "amazon", "open-graph", "html"];

/** One product from all parts: each field from the best source that has it; photos from all. */
export function mergeProducts(parts: (Part | null)[]): ExtractedProduct {
  const sorted = parts
    .filter((part): part is Part => part !== null)
    .sort((a, b) => ORDER.indexOf(a.source) - ORDER.indexOf(b.source));
  const firstOf = <K extends "title" | "description" | "brand" | "price" | "currency">(key: K) =>
    sorted.map((part) => part[key]).find((value) => value !== null && value !== undefined) ?? null;

  // The same photo often appears in several sources, at different sizes (?width=…, ?v=…).
  const seen = new Set<string>();
  const images: string[] = [];
  for (const image of sorted.flatMap((part) => part.images ?? [])) {
    const key = image.replace(/[?#].*$/, "").replace(/^https?:/, "");
    if (seen.has(key)) continue;
    seen.add(key);
    images.push(image);
  }

  const useful = (part: Part) =>
    Boolean(
      part.title ||
      part.description ||
      (part.price !== null && part.price !== undefined) ||
      part.images?.length,
    );
  return {
    title: firstOf("title"),
    description: firstOf("description"),
    price: firstOf("price"),
    currency: firstOf("currency"),
    brand: firstOf("brand"),
    images,
    sources: [...new Set(sorted.filter(useful).map((part) => part.source))],
  };
}
