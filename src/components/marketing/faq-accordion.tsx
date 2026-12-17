import Link from "next/link";
import type { NavLink } from "@config/site";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export type FaqItem = { question: string; answer: string; link?: NavLink };

type FaqAccordionProps = {
  /** id of the heading (the section points to it with aria-labelledby). */
  id: string;
  title: string;
  items: FaqItem[];
};

// FAQ accordion used on /pricing and the use-case pages. Add FAQPage JSON-LD next to it
// (faqJsonLd in src/lib/seo.ts) so Google can read the questions.
export function FaqAccordion({ id, title, items }: FaqAccordionProps) {
  return (
    <section aria-labelledby={id} className="mx-auto max-w-3xl">
      <h2 id={id} className="text-center text-3xl font-bold sm:text-4xl">
        {title}
      </h2>
      <Accordion className="mt-8 rounded-3xl glass px-5 sm:px-7">
        {items.map((item) => (
          <AccordionItem key={item.question} value={item.question} className="border-border">
            <AccordionTrigger className="py-5 text-base hover:no-underline">
              {item.question}
            </AccordionTrigger>
            <AccordionContent className="pb-5 text-muted-foreground">
              <p>
                {item.answer}
                {item.link && (
                  <>
                    {" "}
                    <Link href={item.link.href}>{item.link.label}</Link>
                  </>
                )}
              </p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

/** The answers as plain text (link label included), for FAQPage JSON-LD. */
export function faqAsText(items: FaqItem[]) {
  return items.map(({ question, answer, link }) => ({
    question,
    answer: link ? `${answer} ${link.label}.` : answer,
  }));
}
