// Company details used by the legal pages, the contact page and the about page.
//
// TODO before launch: replace every [placeholder] with the real details (from your
// company registration / GST certificate) and have a lawyer review the legal pages.

import { creditCosts } from "@config/pricing";
import { siteConfig } from "@config/site";

export const company = {
  /** Registered legal name, e.g. "Example Technologies Private Limited". */
  legalName: "[Company legal name] Private Limited",
  /** Short name used in the policies ("we", "us"). */
  brand: siteConfig.name,
  registeredAddress: "[Registered office address], [City], [State] [PIN code], India",
  cin: "[CIN]",
  gstin: "[GSTIN]",
  /** City whose courts handle disputes (Terms of Service). */
  jurisdictionCity: "[City]",
  supportEmail: siteConfig.supportEmail,
  // TODO: create these inboxes once the domain is set up.
  legalEmail: "legal@yourbrand.com",
  abuseEmail: "abuse@yourbrand.com",
  /** Required by the IT Rules 2021, the DPDP Rules 2025 and consumer rules. */
  grievanceOfficer: {
    name: "[Grievance Officer name]",
    designation: "Grievance Officer",
    email: "grievance@yourbrand.com",
    phone: "[+91 phone number]",
    hours: "Monday to Friday, 10:00–18:00 IST (except public holidays)",
  },
  /** Shown at the top of every legal page. Update whenever a policy changes. */
  legalLastUpdated: "17 December 2026",
};

export const aboutContent = {
  eyebrow: "About us",
  title: "Great video ads shouldn't need a film crew",
  intro: `${siteConfig.name} helps Indian D2C brands turn a product link into ready-to-run vertical video ads — with AI presenters who speak English, Hindi and Hinglish — in minutes, at a fraction of the cost of a shoot.`,
  story: {
    title: "Why we started",
    paragraphs: [
      "Short video sells, but making it is slow and expensive. A single creator video can cost more than a small brand's monthly ad budget, and it still has to be re-shot for every new hook, offer or language.",
      `We built ${siteConfig.name} so a two-person skincare brand in Jaipur can test as many ideas as a big company in Mumbai — and so every brand can talk to customers in the language they actually scroll in.`,
    ],
  },
  values: [
    {
      title: "Made for India first",
      description:
        "Indian presenters, Hindi and Hinglish voices, INR pricing and festival templates — then the rest of the world.",
    },
    {
      title: "Honest AI",
      description:
        "Every ad is labelled as AI-generated. Presenters are AI faces, never real people without consent. Scripts avoid fake testimonials and medical or income claims.",
    },
    {
      title: "Fast and affordable",
      description: `Ads in minutes, priced in credits — trying a new hook on an ad costs just ${creditCosts.extraHook.credits} credits.`,
    },
  ],
  responsible: {
    title: "How we use AI responsibly",
    points: [
      "All presenters are AI-generated. We never recreate a real person's face or voice without their signed consent.",
      "Every output is labelled as AI-generated in its file details, as India's IT Rules require.",
      "Our script writer avoids fake personal testimonials, medical claims and income claims.",
      "Requests that break our Acceptable Use Policy are blocked before anything is generated.",
    ],
  },
};

export const contactContent = {
  eyebrow: "Contact",
  title: "Talk to us",
  description: "Questions about plans, a custom agency setup or a partnership? Send us a message.",
  // TODO: confirm the reply time you can actually keep.
  replyTime: "We usually reply within 1–2 business days.",
  topics: ["Sales & plans", "Support", "Agency / partnership", "Press", "Something else"] as const,
  success: {
    title: "Thanks — message received",
    description: "We'll get back to you at",
    again: "Send another message",
  },
};
