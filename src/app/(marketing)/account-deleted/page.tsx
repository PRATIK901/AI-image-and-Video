import type { Metadata } from "next";
import Link from "next/link";
import { accountDataContent } from "@config/account";
import { siteConfig } from "@config/site";
import { buttonVariants } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";

// /account-deleted — where people land after Settings → Delete account (their session is
// already gone). Not in the sitemap.

export const metadata: Metadata = {
  ...pageMetadata({
    title: siteConfig.auth.deleted.label,
    description: "This account has been deleted.",
    path: siteConfig.auth.deleted.href,
  }),
  robots: { index: false, follow: false },
};

export default function AccountDeletedPage() {
  const { title, text } = accountDataContent.deleted;
  return (
    <section className="mx-auto max-w-lg px-4 py-20 sm:py-28">
      <div className="space-y-5 rounded-2xl glass p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold">{title}</h1>
        <p className="text-muted-foreground">{text}</p>
        <p className="text-sm text-muted-foreground">
          Questions? Write to{" "}
          <a
            href={`mailto:${siteConfig.supportEmail}`}
            className="font-medium text-foreground underline decoration-brand-violet/60 underline-offset-4"
          >
            {siteConfig.supportEmail}
          </a>
          .
        </p>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Back to the home page
        </Link>
      </div>
    </section>
  );
}
