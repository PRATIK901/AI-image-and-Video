// Navigation and words for the signed-in app (/app). Icons are matched by `id` in
// src/components/dashboard/nav-icons.tsx. Order = order in the sidebar.

import { siteConfig } from "@config/site";

const app = siteConfig.auth.app.href;

export type AppNavId =
  | "create"
  | "ads"
  | "products"
  | "presenters"
  | "brandKit"
  | "images"
  | "templates"
  | "billing"
  | "referrals"
  | "settings";

export type AppNavItem = {
  id: AppNavId;
  label: string;
  href: string;
  /** Shown in the phone's bottom tab bar (the rest go under "More"). */
  mobile?: boolean;
  /** Stands out in the sidebar (gradient). */
  highlight?: boolean;
};

export const appNav: AppNavItem[] = [
  { id: "create", label: "Create ad", href: `${app}/create`, mobile: true, highlight: true },
  { id: "ads", label: "My ads", href: `${app}/ads`, mobile: true },
  { id: "products", label: "Products", href: `${app}/products`, mobile: true },
  { id: "presenters", label: "Presenters", href: `${app}/presenters`, mobile: true },
  { id: "brandKit", label: "Brand kit", href: `${app}/brand-kit` },
  { id: "images", label: "Image studio", href: `${app}/images` },
  { id: "templates", label: "Templates", href: `${app}/templates` },
  { id: "billing", label: "Billing & credits", href: `${app}/billing` },
  { id: "referrals", label: "Invite friends", href: `${app}/referrals` },
  { id: "settings", label: "Settings", href: `${app}/settings` },
];

export const appHref = (id: AppNavId) => appNav.find((item) => item.id === id)?.href ?? app;

/** One brand kit in the editor: /app/brand-kit?kit=<id>. */
export const brandKitHref = (kitId: string) =>
  `${appHref("brandKit")}?kit=${encodeURIComponent(kitId)}`;

/** One product's editor: /app/products/<id>. */
export const productHref = (productId: string) =>
  `${appHref("products")}/${encodeURIComponent(productId)}`;

/** The ad creative maker for one gallery image: /app/images/<id>. */
export const creativeHref = (imageId: string) =>
  `${appHref("images")}/${encodeURIComponent(imageId)}`;

/** One ad (a project with its hook variations) and its live status: /app/ads/<id>. */
export const adHref = (projectId: string) => `${appHref("ads")}/${encodeURIComponent(projectId)}`;

/**
 * Create ad, opened for a product and / or a festival template, or to continue a saved draft:
 * /app/create?product=…&template=…  or  /app/create?draft=…
 */
export function createAdHref(
  options: { product?: string; template?: string; draft?: string } = {},
) {
  const query = new URLSearchParams(
    Object.entries(options).filter((entry): entry is [string, string] => Boolean(entry[1])),
  ).toString();
  return query ? `${appHref("create")}?${query}` : appHref("create");
}

/** Steps on the /app home checklist (each is "done" from real data, see src/server/dashboard.ts). */
export const onboardingChecklist = [
  {
    id: "brandKit",
    title: "Add your brand kit",
    description: "Logo, colours and tone, used on every ad.",
    href: appHref("brandKit"),
  },
  {
    id: "product",
    title: "Import your first product",
    description: "Paste a product link or upload photos.",
    href: appHref("products"),
  },
  {
    id: "ad",
    title: "Make your first ad",
    description: "Pick a presenter, language and hook.",
    href: appHref("create"),
  },
] as const;

export type ChecklistId = (typeof onboardingChecklist)[number]["id"];

/** Browser-tab title of an app page, e.g. appTitle("ads") → "My ads". */
export const appTitle = (id: AppNavId) => appNav.find((item) => item.id === id)?.label ?? "";
