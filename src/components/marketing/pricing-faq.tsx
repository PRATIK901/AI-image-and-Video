import Link from "next/link";
import { pricingContent, pricingFaq } from "@config/landing";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

// Pricing FAQ accordion. Questions and answers live in config/landing.ts (pricingFaq).
export function PricingFaq() {
  return (
    <section aria-labelledby="pricing-faq-title" className="mx-auto max-w-3xl">
      <h2 id="pricing-faq-title" className="text-center text-3xl font-bold sm:text-4xl">
        {pricingContent.faqTitle}
      </h2>
      <Accordion className="mt-8 rounded-3xl glass px-5 sm:px-7">
        {pricingFaq.map((item) => (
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
