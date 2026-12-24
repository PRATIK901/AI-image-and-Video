// Single source of truth for brand details, navigation and footer links.
// Anything that shows the brand name, tagline, support email, social links or nav links
// must import from here, so renaming the brand is a one-line change.

import { publicEnv } from "@/lib/public-env";

export type Currency = "INR" | "USD";

export type NavLink = { label: string; href: string };

// SEO landing pages at /use-cases/<slug>. Their content is in config/use-cases.ts
// (TypeScript makes sure every slug here has a page there).
const useCasePages = {
  "ai-ugc-video-ads": "AI UGC video ads",
  "ai-product-video-maker": "AI product video maker",
  "hindi-video-ads": "Hindi video ads",
  "skincare-video-ads": "Skincare video ads",
  "fashion-reels-ads": "Fashion Reels ads",
  "diwali-sale-video-ads": "Diwali sale video ads",
  "ugc-ads-for-agencies": "UGC ads for agencies",
} as const;

export type UseCaseSlug = keyof typeof useCasePages;

export const pathForUseCase = (slug: UseCaseSlug) => `/use-cases/${slug}`;

export const useCaseSlugs = Object.keys(useCasePages) as UseCaseSlug[];

const useCaseLinks: NavLink[] = useCaseSlugs.map((slug) => ({
  label: useCasePages[slug],
  href: pathForUseCase(slug),
}));

// Every link must lead to a real page: a missing one is a broken link for visitors, and the
// navbar's prefetch of it logs a 404 that costs Best Practices points in Lighthouse.
const links = {
  // The features section of the home page (there is no /features page).
  features: { label: "Features", href: "/#features" },
  useCases: { label: "Use cases", href: "/use-cases" },
  showcase: { label: "Showcase", href: "/showcase" },
  pricing: { label: "Pricing", href: "/pricing" },
  blog: { label: "Blog", href: "/blog" },
  about: { label: "About", href: "/about" },
  contact: { label: "Contact", href: "/contact" },
  changelog: { label: "Changelog", href: "/changelog" },
  // Legal pages
  terms: { label: "Terms of Service", href: "/terms" },
  privacy: { label: "Privacy Policy", href: "/privacy" },
  refunds: { label: "Refund Policy", href: "/refunds" },
  acceptableUse: { label: "Acceptable Use", href: "/acceptable-use" },
  aiContentPolicy: { label: "AI Content Policy", href: "/ai-content-policy" },
  grievance: { label: "Grievance Officer", href: "/grievance" },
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
  // TODO: your WhatsApp Business number with country code, digits only (e.g. "919876543210").
  // Empty = the "contact us to upgrade" box shows only email.
  whatsappNumber: "",
  // TODO: replace with the real profile links.
  social: {
    instagram: "https://instagram.com/yourbrand",
    youtube: "https://youtube.com/@yourbrand",
    x: "https://x.com/yourbrand",
    linkedin: "https://linkedin.com/company/yourbrand",
  },
  // Main marketing pages, e.g. siteConfig.links.pricing.href
  links,
  // SEO landing pages, e.g. siteConfig.useCasePages["hindi-video-ads"] → "Hindi video ads"
  useCasePages,
  // Top navigation (marketing pages)
  nav: [links.features, links.useCases, links.showcase, links.pricing, links.blog],
  auth: {
    login: { label: "Log in", href: "/login" },
    signup: { label: "Start free", href: "/signup" },
    // Signed-in pages (protected by src/proxy.ts)
    app: { label: "Dashboard", href: "/app" },
    onboarding: { label: "Set up your workspace", href: "/onboarding" },
    // Where suspended people land (set by an admin in /admin/users)
    suspended: { label: "Account suspended", href: "/account-suspended" },
    // Where people land after deleting their account (Settings → Delete account)
    deleted: { label: "Account deleted", href: "/account-deleted" },
    // Where Google sends people back after signing in (src/app/(auth)/auth/callback)
    callback: { label: "Signing you in", href: "/auth/callback" },
  },
  footer: {
    product: [links.features, links.showcase, links.pricing, links.blog, links.changelog],
    useCases: useCaseLinks,
    company: [links.about, links.contact],
    legal: [
      links.terms,
      links.privacy,
      links.refunds,
      links.acceptableUse,
      links.aiContentPolicy,
      links.grievance,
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
