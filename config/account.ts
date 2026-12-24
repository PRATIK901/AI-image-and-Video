// "Your data" in /app/settings: download everything, or delete the account. Plain words only
// (used by server and client code). The rules behind them: src/server/account-deletion.ts and
// the database function delete_account(); the export: src/server/account-export.ts.

export const accountDataContent = {
  title: "Your data",
  description:
    "Download a copy of everything in your account, or delete it. Under India's data protection law you can ask for either at any time.",
  export: {
    label: "Download my data",
    description:
      "A ZIP file with your finished ads, product photos, logos and studio images, and a file (account.json) with your account details, scripts and credit history.",
  },
  delete: {
    label: "Delete account",
    title: "Delete your account?",
    /** What goes, shown in the dialog. */
    goes: [
      "Your ads, scripts, products, brand kits and images, and every file of them.",
      "Your credits, including unused ones. They aren't refunded.",
      "Your sign-in. You can't undo this, and a new account doesn't get another free trial.",
    ],
    /** Shown when the workspace has payments. */
    keptForLaw:
      "We keep the record of your payments (amount, date, invoice), as Indian tax law requires.",
    confirmLabel: "Type your email to confirm",
    confirmMismatch: "That isn't the email of this account.",
    button: "Delete my account for good",
    downloadFirst: "Want a copy first? Download your data before you delete.",
  },
  deleted: {
    title: "Your account is deleted",
    text: "Your ads, files and account details are gone. Thanks for trying us. If you change your mind, you're welcome to start a new account.",
  },
} as const;

/** Where "Download my data" points (GET, a ZIP). */
export const accountExportHref = "/api/account/export";

/** Name of the export file, e.g. glow-co-data-2026-12-24.zip */
export function exportFileName(brand: string, day: string) {
  const slug = brand
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${slug || "account"}-data-${day}.zip`;
}
