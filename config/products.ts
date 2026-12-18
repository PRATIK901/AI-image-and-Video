// Product import and the product editor (/app/products). The database checks the same limits
// (supabase/migrations/20261218065422_product_import.sql): change both together.

export const productLimits = {
  name: 200,
  brand: 120,
  description: 5000,
  /** Benefits and pain points: how many, and how long each one may be. */
  listItems: 5,
  listItemLength: 150,
  targetCustomer: 300,
  /** Photos a product can have, and how many an import copies from the page. */
  photos: 12,
  importedPhotos: 8,
  /** Link imports per workspace per hour (each one reads a page and calls the text model). */
  importsPerHour: 30,
} as const;

/** Currencies offered in the product form. Imports keep any 3-letter code the page gives. */
export const productCurrencies = ["INR", "USD", "AED", "GBP", "EUR", "SGD", "AUD", "CAD"] as const;

/** Shops we know how to read (shown in the "Add product" dialog). */
export const supportedStores = ["Shopify", "WooCommerce", "Amazon", "Flipkart"] as const;
