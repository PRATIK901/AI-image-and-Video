// The command palette (Ctrl / Cmd + K) and the keyboard shortcuts of the create-ad wizard.
// App sections come from config/app.ts and ad templates from config/templates.ts by themselves.

import { appHref, type AppNavId } from "@config/app";
import { siteConfig } from "@config/site";

/** Extra words people may type to find an app section. */
export const sectionKeywords: Record<AppNavId, string> = {
  create: "new video make generate wizard",
  ads: "library videos download share",
  products: "import shop catalogue",
  presenters: "avatars faces actors favourites",
  brandKit: "logo colours fonts end card",
  images: "photos pictures gallery creative background upscale",
  templates: "diwali holi festival sale recipes",
  billing: "buy top up plan payment invoices balance invite code redeem",
  referrals: "refer friend invite link bonus credits",
  settings: "profile account workspace",
};

export type QuickActionId =
  "addProduct" | "buyCredits" | "creditHistory" | "emails" | "help" | "signOut";

/** Things to do from anywhere. `href` opens a page; "signOut" runs in the palette. */
export const quickActions: {
  id: QuickActionId;
  label: string;
  keywords: string;
  href?: string;
}[] = [
  {
    id: "addProduct",
    label: "Add a product",
    keywords: "new import paste link shopify amazon",
    href: `${appHref("products")}?add=1`,
  },
  {
    id: "buyCredits",
    label: "Buy credits",
    keywords: "top up plan upgrade payment",
    href: appHref("billing"),
  },
  {
    id: "creditHistory",
    label: "See credit history",
    keywords: "ledger spent refunds",
    href: `${appHref("billing")}#history`,
  },
  {
    id: "emails",
    label: "Change email preferences",
    keywords: "notifications unsubscribe",
    href: `${appHref("settings")}#email-preferences`,
  },
  {
    id: "help",
    label: "Help & support",
    keywords: "contact email question problem",
    href: siteConfig.links.contact.href,
  },
  { id: "signOut", label: "Sign out", keywords: "log out leave exit" },
];

export const paletteSearch = {
  /** Letters before we search ads and products on the server. */
  minChars: 2,
  maxChars: 60,
  /** Results per kind. */
  perKind: 5,
};

/** Shown in the wizard's shortcut list. "mod" = Ctrl, or ⌘ on a Mac. */
export const wizardShortcutList: { keys: string[]; label: string; single?: boolean }[] = [
  { keys: ["mod", "Enter"], label: "Next step (also while typing)" },
  { keys: ["mod", "S"], label: "Save the draft now" },
  { keys: ["N"], label: "Next step", single: true },
  { keys: ["B"], label: "Back one step", single: true },
  { keys: ["1 – 7"], label: "Open a step", single: true },
  { keys: ["?"], label: "Show this list", single: true },
  { keys: ["mod", "K"], label: "Search and commands, anywhere in the app" },
];
