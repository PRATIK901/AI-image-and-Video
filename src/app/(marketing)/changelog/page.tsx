import Link from "next/link";
import { changelog, changelogTagLabels } from "@config/changelog";
import { siteConfig } from "@config/site";
import { SectionHeading } from "@/components/marketing/section-heading";
import { Badge } from "@/components/ui/badge";
import { pageMetadata } from "@/lib/seo";

// /changelog — what changed in the product, newest first. Entries: config/changelog.ts (the
// in-app "What's new" popup shows the same ones).

export const metadata = pageMetadata({
  title: "Changelog",
  description: `What's new in ${siteConfig.name}: every feature and fix, newest first.`,
  path: siteConfig.links.changelog.href,
});

/** "24 December 2026" from "2026-12-24" (no clock needed). */
const longDate = (date: string) =>
  new Date(`${date}T12:00:00+05:30`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

export default function ChangelogPage() {
  return (
    <div className="px-4 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-28">
      <div className="mx-auto max-w-3xl">
        <SectionHeading
          as="h1"
          id="changelog-title"
          eyebrow="Changelog"
          title="What's new"
          description={`Every update to ${siteConfig.name}, newest first.`}
        />
        <ol className="mt-12 space-y-6">
          {changelog.map((entry) => (
            <li key={entry.id} id={entry.id} className="scroll-mt-24 rounded-2xl glass p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={entry.tag === "new" ? "new" : "secondary"}>
                  {changelogTagLabels[entry.tag]}
                </Badge>
                <time dateTime={entry.date} className="text-sm text-muted-foreground">
                  {longDate(entry.date)}
                </time>
              </div>
              <h2 className="mt-3 font-heading text-xl font-semibold sm:text-2xl">{entry.title}</h2>
              <p className="mt-2 text-muted-foreground">{entry.summary}</p>
              <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
                {entry.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Want to try it?{" "}
          <Link
            href={siteConfig.auth.signup.href}
            className="font-medium text-foreground underline underline-offset-4"
          >
            {siteConfig.auth.signup.label}
          </Link>
        </p>
      </div>
    </div>
  );
}
