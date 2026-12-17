import type { Metadata } from "next";
import { billing, freeTrial, plans } from "@config/pricing";
import { siteConfig } from "@config/site";

// Helpers for page metadata and JSON-LD structured data (what Google reads about a page).

type PageMetadataOptions = {
  /** Page title; the root layout adds " · <brand>" after it (unless `absoluteTitle`). */
  title: string;
  /** Use the title exactly as given (home page). */
  absoluteTitle?: boolean;
  description: string;
  /** Path of the page, e.g. "/pricing". Becomes the canonical URL. */
  path: string;
  /** "article" for blog posts, "website" for everything else. */
  type?: "website" | "article";
  /** Blog posts: publish date (YYYY-MM-DD). */
  publishedTime?: string;
  /** The page has its own opengraph-image.tsx / twitter-image.tsx next to it. */
  ownImage?: boolean;
};

// Default share image (src/app/opengraph-image.tsx). Next.js replaces — not merges — a parent's
// openGraph settings, so pages name it explicitly. Pages with their own opengraph-image.tsx
// (use cases, blog posts) pass `ownImage: true`, because an image listed here would win.
const defaultImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${siteConfig.name} — ${siteConfig.tagline}`,
};

// Title, description, canonical URL and social-preview text and image for a page.
export function pageMetadata({
  title,
  absoluteTitle = false,
  description,
  path,
  type = "website",
  publishedTime,
  ownImage = false,
}: PageMetadataOptions): Metadata {
  // Shared links show "Pricing · YourBrand" like the browser tab.
  const shareTitle = absoluteTitle ? title : `${title} · ${siteConfig.name}`;
  // Leave `images` out completely (not undefined) so the page's own image file is used.
  const images = ownImage ? {} : { images: [defaultImage] };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: shareTitle,
      description,
      url: path,
      siteName: siteConfig.name,
      locale: "en_IN",
      type,
      ...images,
      ...(publishedTime && { publishedTime }),
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      ...images,
    },
  };
}

const absolute = (path: string) => new URL(path, siteConfig.url).toString();

/** Who we are: name, site, logo, contact and social profiles. */
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.url,
    logo: absolute("/icon"),
    email: siteConfig.supportEmail,
    sameAs: Object.values(siteConfig.social),
  };
}

/** The product, with every plan as an offer in INR and USD (from config/pricing.ts). */
export function softwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Web",
    offers: [
      {
        "@type": "Offer",
        name: `Free trial (${freeTrial.ads} ads)`,
        price: 0,
        priceCurrency: "INR",
        url: absolute(siteConfig.links.pricing.href),
      },
      ...plans.flatMap((plan) =>
        (["INR", "USD"] as const).map((currency) => ({
          "@type": "Offer",
          name: `${plan.name} plan (${plan.credits} credits per ${billing.period})`,
          price: plan.price[currency],
          priceCurrency: currency,
          url: absolute(siteConfig.links.pricing.href),
        })),
      ),
    ],
  };
}

/** A list of questions and answers shown on the page. */
export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

/** A blog post. */
export function articleJsonLd(post: {
  title: string;
  description: string;
  path: string;
  date: string;
  updated?: string;
  author: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    url: absolute(post.path),
    // The post's own share image URL gets a build hash, so point to the site's default one.
    image: absolute("/opengraph-image"),
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    author: { "@type": "Organization", name: post.author, url: siteConfig.url },
    publisher: { "@type": "Organization", name: siteConfig.name, logo: absolute("/icon") },
  };
}
