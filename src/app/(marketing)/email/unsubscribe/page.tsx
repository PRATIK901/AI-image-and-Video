import type { Metadata } from "next";
import { Suspense } from "react";
import { emailCategories, emailPreferencesContent } from "@config/emails";
import { UnsubscribeForm } from "@/components/settings/unsubscribe-form";
import { Skeleton } from "@/components/ui/skeleton";
import { pageMetadata } from "@/lib/seo";
import { readUnsubscribeToken } from "@/server/email-unsubscribe";

// /email/unsubscribe?token=… — the "Unsubscribe" link in our optional emails. Shows which
// emails it stops and a button (opening the link alone changes nothing). Not in the sitemap.

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Unsubscribe",
    description: "Stop a kind of email.",
    path: "/email/unsubscribe",
  }),
  robots: { index: false, follow: false },
};

async function Unsubscribe({
  searchParams,
}: {
  searchParams: PageProps<"/email/unsubscribe">["searchParams"];
}) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";
  const target = readUnsubscribeToken(value);
  if (!target) {
    return <p className="text-muted-foreground">{emailPreferencesContent.unsubscribe.invalid}</p>;
  }
  const category = emailCategories.find((item) => item.id === target.category)!;
  return (
    <>
      <p className="text-muted-foreground">
        <strong className="text-foreground">{category.label}:</strong> {category.description}
      </p>
      <UnsubscribeForm token={value} />
    </>
  );
}

export default function UnsubscribePage({ searchParams }: PageProps<"/email/unsubscribe">) {
  return (
    <section className="mx-auto max-w-lg px-4 py-20 sm:py-28">
      <div className="space-y-5 rounded-2xl glass p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold">
          {emailPreferencesContent.unsubscribe.title}
        </h1>
        <Suspense fallback={<Skeleton className="h-20 w-full" />}>
          <Unsubscribe searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}
