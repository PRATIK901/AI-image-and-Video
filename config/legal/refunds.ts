// Template — have a lawyer review before launch.
// Refund Policy for /refunds. Must say the same as the pricing FAQ (config/landing.ts → pricingFaq).
// DRAFT: payment refunds (section 3) depend on the payment provider — confirm before launch.

import { company } from "@config/company";
import { billing, creditValidity, freeTrial } from "@config/pricing";
import { siteConfig } from "@config/site";
import type { LegalDoc } from "./types";

const { links } = siteConfig;

export const refundsDoc: LegalDoc = {
  title: "Refund Policy",
  description: `How credit refunds, cancellations and payment refunds work at ${company.brand}.`,
  summary: [
    "If a generation fails on our side, its credits go back to your balance automatically — you don't need to ask.",
    "Credits are refunded as credits, not cash.",
    "You can cancel anytime; your plan runs until the end of the period you've paid for.",
    "Charged by mistake or twice? Write to us within 7 days and we'll refund it.",
  ],
  sections: [
    {
      id: "failed",
      title: "1. Automatic credit refunds for failed generations",
      body: [
        "When you start a generation, we reserve its credits. If the generation fails — for example the AI provider returns an error, times out, or the final video can't be assembled — the reserved credits are returned to your balance automatically, usually within a few minutes. You'll see a refund line in your credit history.",
        "If a request is blocked by our safety checks before generating, no credits are used.",
      ],
    },
    {
      id: "quality",
      title: "2. Outputs you're not happy with",
      body: [
        "AI results vary. A generation that finished successfully but that you don't like (for example you prefer a different hook or presenter) is not a failed generation and isn't refunded automatically.",
        `If an Output is clearly broken — for example silent audio, a frozen or corrupted video, captions in the wrong language, or lip-sync far out of time — email ${company.supportEmail} within 7 days with the job ID. If we confirm the problem, we'll refund the credits or regenerate the ad for free.`,
      ],
    },
    {
      id: "payments",
      title: "3. Plan payments",
      body: [
        `Plans are billed every ${billing.period} in advance. Because credits can be used immediately, plan payments are generally non-refundable once the billing period has started.`,
        "We will refund a payment in these cases:",
        {
          list: [
            "You were charged twice, or charged after cancelling.",
            "You were charged by mistake (for example a technical error on our side).",
            "You request a refund within 7 days of your first-ever paid plan and have used fewer than 10% of its credits.",
            "The law requires a refund.",
          ],
        },
        `Email ${company.supportEmail} from your account email with the invoice number. Approved refunds go back to the original payment method within 5–10 business days (timing depends on your bank or the payment provider).`,
      ],
    },
    {
      id: "credits",
      title: "4. Credits",
      body: [
        "Credits have no cash value and can't be exchanged for money, transferred or sold.",
        `Unused plan credits roll over once: they stay usable for ${creditValidity.planRolloverMonths} more month after the billing period they came with, then expire. Top-up credits last ${creditValidity.topUpMonths} months and free-trial credits ${creditValidity.trialDays} days. We always use the credits that expire first.`,
        `Free trial credits (${freeTrial.credits}) have no monetary value and are not refundable.`,
      ],
    },
    {
      id: "cancel",
      title: "5. Cancelling your plan",
      body: [
        "Cancel at any time from your billing settings. You won't be charged again, and your plan and remaining credits stay active until the end of the period you've paid for. We don't give partial refunds for the unused part of a period, except where the law requires it.",
      ],
    },
    {
      id: "termination",
      title: "6. Closed and deleted accounts",
      body: [
        "If we close an account for breaking our Terms or Acceptable Use Policy, unused credits and the current plan payment are not refunded.",
        "If you delete your account yourself, your plan ends at once and unused credits are lost. They aren't refunded, so use or download what you need first.",
      ],
    },
    {
      id: "contact",
      title: "7. Questions or disputes",
      body: [
        `Email ${company.supportEmail}. If you're not satisfied with our answer, you can contact our Grievance Officer at ${company.grievanceOfficer.email}. Please contact us before raising a chargeback with your bank, so we can fix it faster.`,
      ],
    },
  ],
  related: [links.pricing, links.terms, links.grievance],
};
