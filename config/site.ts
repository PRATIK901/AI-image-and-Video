// Single source of truth for brand details, navigation and footer links.
// Anything that shows the brand name, tagline, support email, social links or nav links
// must import from here, so renaming the brand is a one-line change.

import { publicEnv } from "@/lib/env";

export type Currency = "INR" | "USD";

export type NavLink = { label: string; href: string };

// Pages that don't exist yet show the 404 page until they are built.
const links = {
  features: { label: "Features", href: "/features" },
  useCases: { label: "Use cases", href: "/use-cases" },
  showcase: { label: "Showcase", href: "/showcase" },
  pricing: { label: "Pricing", href: "/pricing" },
  blog: { label: "Blog", href: "/blog" },
  contact: { label: "Contact", href: "/contact" },
  refunds: { label: "Refund Policy", href: "/legal/refunds" },
} satisfies Record<string, NavLink>;

export const siteConfig = {
  name: "YourBrand",
  tagline: "Scroll-stopping UGC video ads in minutes",
  description:
    "Ready-to-run AI UGC video ads for D2C brands, with Indian presenters and English, Hindi and Hinglish voices.",
  // Public URL of the site (NEXT_PUBLIC_APP_URL). Used for links in emails and social previews.
  url: publicEnv.NEXT_PUBLIC_APP_URL,
  // TODO: replace with the real support inbox once the domain is bought.
  supportEmail: "support@yourbrand.com",
  // TODO: replace with the real profile links.
  social: {
    instagram: "https://instagram.com/yourbrand",
    youtube: "https://youtube.com/@yourbrand",
    x: "https://x.com/yourbrand",
    linkedin: "https://linkedin.com/company/yourbrand",
  },
  // Main marketing pages, e.g. siteConfig.links.pricing.href
  links,
  // Top navigation (marketing pages)
  nav: [links.features, links.useCases, links.showcase, links.pricing, links.blog],
  auth: {
    login: { label: "Log in", href: "/login" },
    signup: { label: "Start free", href: "/signup" },
  },
  footer: {
    product: [links.features, links.showcase, links.pricing, links.blog],
    useCases: [
      { label: "Beauty & skincare", href: "/use-cases/beauty-skincare" },
      { label: "Fashion", href: "/use-cases/fashion" },
      { label: "Food & beverages", href: "/use-cases/food-beverages" },
      { label: "Gadgets", href: "/use-cases/gadgets" },
      { label: "Festival campaigns", href: "/use-cases/festivals" },
    ],
    company: [{ label: "About", href: "/about" }, links.contact],
    legal: [
      { label: "Terms of Service", href: "/legal/terms" },
      { label: "Privacy Policy", href: "/legal/privacy" },
      links.refunds,
      { label: "Acceptable Use", href: "/legal/acceptable-use" },
      { label: "AI Content Policy", href: "/legal/ai-content-policy" },
      { label: "Grievance Officer", href: "/legal/grievance-officer" },
    ],
  } satisfies Record<string, NavLink[]>,
  madeIn: "Made in India 🇮🇳 for brands everywhere",
  // India first: visitors from India (and unknown locations) see INR, everyone else USD.
  defaultCurrency: "INR" as Currency,
} as const;

/**
 * Picks the currency to show for a visitor's country.
 * `countryCode` is a 2-letter code like "IN" or "US" (on Vercel it comes from the
 * `x-vercel-ip-country` request header). Unknown country -> default (INR).
 */
export function currencyForCountry(countryCode?: string | null): Currency {
  if (!countryCode) return siteConfig.defaultCurrency;
  return countryCode.toUpperCase() === "IN" ? "INR" : "USD";
}

/**
 * Formats a price: formatPrice(1999, "INR") -> "₹1,999", formatPrice(29, "USD") -> "$29".
 * maxDecimals allows e.g. formatPrice(2.9, "USD", 1) -> "$2.9".
 */
export function formatPrice(amount: number, currency: Currency, maxDecimals = 0): string {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(amount);
}
