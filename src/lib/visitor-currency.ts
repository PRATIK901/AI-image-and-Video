import "server-only";

import { headers } from "next/headers";
import { currencyForCountry, type Currency } from "@config/site";

/** Vercel adds this header with the visitor's 2-letter country code, e.g. "IN" or "US". */
const COUNTRY_HEADER = "x-vercel-ip-country";

/**
 * Currency to show first: INR for India, USD elsewhere, INR when unknown
 * (e.g. on localhost, where there is no Vercel header).
 * Reads a request header, so use it inside a <Suspense> boundary (Next.js Cache Components).
 */
export async function getVisitorCurrency(): Promise<Currency> {
  const country = (await headers()).get(COUNTRY_HEADER);
  return currencyForCountry(country);
}
