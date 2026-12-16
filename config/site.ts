// Single source of truth for brand details.
// Anything that shows the brand name, tagline, support email or social links
// must import from here, so renaming the brand is a one-line change.

export type Currency = "INR" | "USD";

export const siteConfig = {
  name: "YourBrand",
  tagline: "Scroll-stopping UGC video ads in minutes",
  description:
    "Ready-to-run AI UGC video ads for D2C brands, with Indian presenters and English, Hindi and Hinglish voices.",
  // Public URL of the site. Used for links in emails and social previews.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  // TODO: replace with the real support inbox once the domain is bought.
  supportEmail: "support@yourbrand.com",
  // TODO: replace with the real profile links.
  social: {
    instagram: "https://instagram.com/yourbrand",
    youtube: "https://youtube.com/@yourbrand",
    x: "https://x.com/yourbrand",
    linkedin: "https://linkedin.com/company/yourbrand",
  },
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

/** Formats a whole-unit price: formatPrice(1999, "INR") -> "₹1,999", formatPrice(29, "USD") -> "$29". */
export function formatPrice(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
