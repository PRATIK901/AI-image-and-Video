import Link from "next/link";
import { ChevronDownIcon } from "lucide-react";
import type { ReactNode } from "react";
import { company } from "@config/company";
import type { LegalBlock, LegalDoc } from "@config/legal/types";

// Turns email addresses inside a sentence into mailto links.
const EMAIL = /([\w.+-]+@[\w-]+\.[\w.-]*\w)/;

function TextWithEmails({ text }: { text: string }) {
  return text.split(EMAIL).map((part, i) =>
    // split() with a capture group puts the matches at the odd positions.
    i % 2 === 1 ? (
      <a
        key={i}
        href={`mailto:${part}`}
        className="font-medium text-foreground underline decoration-brand-violet/60 underline-offset-4 hover:decoration-brand-violet"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") {
    return (
      <p>
        <TextWithEmails text={block} />
      </p>
    );
  }
  return (
    <ul className="list-disc space-y-2 pl-5 marker:text-brand-violet">
      {block.list.map((item) => (
        <li key={item} className="pl-1">
          <TextWithEmails text={item} />
        </li>
      ))}
    </ul>
  );
}

type LegalPageProps = {
  doc: LegalDoc;
  /** Extra content shown above the sections (e.g. the grievance officer's contact card). */
  children?: ReactNode;
};

// Clean, readable layout for long policy text: title, last-updated date, summary,
// table of contents (sticky on desktop, foldable on mobile) and the sections.
export function LegalPage({ doc, children }: LegalPageProps) {
  const toc = (
    <ol className="space-y-2 text-sm touch:space-y-0">
      {doc.sections.map((section) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className="text-muted-foreground transition-colors hover:text-foreground touch:flex touch:min-h-11 touch:items-center"
          >
            {section.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="px-4 pt-12 pb-20 sm:px-6 sm:pt-16 sm:pb-28">
      <div className="mx-auto max-w-5xl">
        <header className="max-w-3xl">
          <p className="text-sm font-semibold tracking-wide text-brand-violet uppercase">Legal</p>
          <h1 className="mt-3 text-3xl font-bold text-balance sm:text-5xl">{doc.title}</h1>
          <p className="mt-4 text-base text-pretty text-muted-foreground sm:text-lg">
            {doc.description}
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Last updated: <time>{company.legalLastUpdated}</time>
          </p>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-14">
          {/* Table of contents: sticky sidebar on desktop */}
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-24">
              <p className="mb-3 text-xs font-semibold tracking-wide text-foreground uppercase">
                On this page
              </p>
              {toc}
            </div>
          </nav>

          <div className="max-w-[68ch] min-w-0">
            {/* Table of contents: foldable on mobile */}
            <details className="group mb-8 rounded-xl border border-border bg-surface px-4 lg:hidden">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-semibold [&::-webkit-details-marker]:hidden">
                On this page
                <ChevronDownIcon
                  aria-hidden="true"
                  className="size-4 transition-transform group-open:rotate-180"
                />
              </summary>
              <nav aria-label="On this page" className="pb-3">
                {toc}
              </nav>
            </details>

            {doc.summary && (
              <aside aria-labelledby="summary-title" className="mb-10 rounded-2xl glass p-5 sm:p-6">
                <h2 id="summary-title" className="text-base font-semibold">
                  The short version
                </h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground marker:text-brand-cyan">
                  {doc.summary.map((point) => (
                    <li key={point}>
                      <TextWithEmails text={point} />
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-muted-foreground">
                  This summary helps you read the policy; the full text below is what applies.
                </p>
              </aside>
            )}

            {children}

            <div className="space-y-10">
              {doc.sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  aria-labelledby={`${section.id}-title`}
                  className="scroll-mt-24"
                >
                  <h2 id={`${section.id}-title`} className="text-xl font-semibold sm:text-2xl">
                    {section.title}
                  </h2>
                  <div className="mt-4 space-y-4 text-base leading-7 text-muted-foreground">
                    {section.body.map((block, i) => (
                      <Block key={i} block={block} />
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <footer className="mt-14 border-t border-border pt-8">
              <h2 className="text-sm font-semibold">Related policies</h2>
              <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm touch:gap-y-0">
                {doc.related.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex items-center text-muted-foreground underline-offset-4 hover:text-foreground hover:underline touch:min-h-11"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
