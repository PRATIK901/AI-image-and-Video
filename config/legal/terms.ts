// Template — have a lawyer review before launch.
// Terms of Service for /terms. Company details come from config/company.ts.

import { company } from "@config/company";
import { billing, creditValidity, freeTrial } from "@config/pricing";
import { siteConfig } from "@config/site";
import type { LegalDoc } from "./types";

const { links } = siteConfig;

export const termsDoc: LegalDoc = {
  title: "Terms of Service",
  description: `The agreement between your business and ${company.brand} for using our AI video ad platform.`,
  summary: [
    `${company.brand} is a tool for businesses to create AI-generated video ads and product images.`,
    "You pay for a plan and spend credits on each generation. Failed generations are refunded in credits automatically.",
    "You are responsible for your inputs, your ads and the claims they make. Every output is labelled as AI-generated.",
    "Don't use the service for anything in our Acceptable Use Policy — no deepfakes, real people without consent, adult, hateful or misleading content.",
  ],
  sections: [
    {
      id: "agreement",
      title: "1. About these terms",
      body: [
        `These Terms of Service ("Terms") are an agreement between ${company.legalName} ("${company.brand}", "we", "us"), a company registered in India (CIN ${company.cin}, registered office ${company.registeredAddress}), and the business or person that creates an account ("you").`,
        `By creating an account or using ${company.brand} you accept these Terms, our Privacy Policy, Acceptable Use Policy, AI Content Policy and Refund Policy. If you use the service for a company, you confirm that you are allowed to accept these Terms on its behalf.`,
      ],
    },
    {
      id: "service",
      title: "2. The service",
      body: [
        `${company.brand} lets you create short video ads with AI-generated presenters, voices, B-roll and captions, plus AI product images, from product links, photos and text you provide ("Inputs"). What we produce for you is called "Output".`,
        "We use third-party AI model providers and cloud services to run the service. Features, models and output quality may change as these providers improve or change their models.",
        "The service is meant for businesses (B2B). It is not meant for personal, household or consumer use.",
      ],
    },
    {
      id: "accounts",
      title: "3. Accounts",
      body: [
        {
          list: [
            "You must be at least 18 years old and give accurate account details.",
            "Keep your login secure. You are responsible for everything done through your account, including by team members you invite.",
            "At sign-up you accept our AI-content declaration: you understand that Outputs are AI-generated and must stay labelled as such.",
            "Tell us right away at " +
              company.supportEmail +
              " if you think someone else is using your account.",
          ],
        },
      ],
    },
    {
      id: "plans",
      title: "4. Plans, credits and payment",
      body: [
        `Paid plans are billed every ${billing.period} in advance and include a number of credits. Each generation uses credits as shown on our Pricing page before you generate.`,
        `The free trial includes ${freeTrial.credits} trial credits. Trial Outputs are ${freeTrial.watermarked ? "watermarked and " : ""}for evaluation only.`,
        "Credits have no cash value, cannot be transferred or sold, and are only used inside the service.",
        `Unused plan credits roll over once: they stay usable for ${creditValidity.planRolloverMonths} more month after the billing period they came with, then expire. Top-up credits last ${creditValidity.topUpMonths} months and free-trial credits ${creditValidity.trialDays} days. We always use the credits that expire first.`,
        "Prices are shown in Indian Rupees (INR) or US Dollars (USD). Applicable taxes, such as GST, are added at checkout where required. Payments are processed by our payment partner; we do not store your full card details.",
        "We may change prices or credit costs. Changes to your plan price apply from your next billing period, and we will tell you in advance by email.",
        "Refunds of credits and payments follow our Refund Policy.",
      ],
    },
    {
      id: "inputs",
      title: "5. Your inputs and responsibilities",
      body: [
        "You keep ownership of your Inputs. You give us permission to use them only to provide, secure and support the service for you.",
        "You confirm that you own or have permission to use everything you upload or link — product photos, logos, brand names, music, text — and that your Inputs don't break any law or anyone else's rights.",
        "You are responsible for the claims your ads make and for following advertising laws and platform rules where you run them, including the ASCI Code, the Consumer Protection Act, 2019 and the Drugs and Magic Remedies (Objectionable Advertisements) Act, 1954.",
      ],
    },
    {
      id: "outputs",
      title: "6. Outputs and AI labelling",
      body: [
        "Subject to these Terms and payment of your plan, you may use Outputs made on a paid plan for any lawful commercial purpose, including paid ads on any platform. We don't claim ownership of your Outputs.",
        "Outputs are created by AI. Similar Outputs may be produced for other customers, and AI-generated content may not be protected by copyright in every country.",
        "As required by India's Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, as amended in 2026, every Output carries a label and metadata identifying it as AI-generated. You must not remove, hide or alter these labels or metadata, and you must keep the content clearly disclosed as AI-generated where you publish it.",
        "Presenters are AI-generated faces and voices. They are not real people and must not be presented as real customers, experts or endorsers.",
      ],
    },
    {
      id: "acceptable-use",
      title: "7. Acceptable use",
      body: [
        "You must follow our Acceptable Use Policy and AI Content Policy. We check requests before generating and may block a request, remove content, suspend or close an account, and report illegal content to the authorities where the law requires it.",
      ],
    },
    {
      id: "ip",
      title: "8. Our intellectual property",
      body: [
        `The ${company.brand} platform, software, AI presenter library, templates, brand and website belong to us or our licensors. These Terms don't give you any rights to them except to use the service as described. Don't copy, resell, reverse-engineer or scrape the service, or use it to build a competing product.`,
        "If you send us feedback or ideas, we may use them without any obligation to you.",
      ],
    },
    {
      id: "third-party",
      title: "9. Third-party services",
      body: [
        "The service relies on third-party providers (for example AI model providers, cloud storage, email and payment partners). We are not responsible for their services, but we choose them carefully and require them to protect your data.",
      ],
    },
    {
      id: "availability",
      title: "10. Availability and changes",
      body: [
        "We work hard to keep the service running but don't promise it will always be available or error-free. Generations can fail or take longer when providers are busy; failed generations are refunded in credits.",
        "We may add, change or remove features. If we make a change that significantly reduces what your paid plan includes, we will tell you in advance.",
      ],
    },
    {
      id: "disclaimer",
      title: "11. Disclaimers",
      body: [
        'The service and Outputs are provided "as is". AI can make mistakes: review every Output (script, captions, pronunciation, product details) before you publish it. We don\'t guarantee any sales, views, ad performance or results.',
      ],
    },
    {
      id: "liability",
      title: "12. Limitation of liability",
      body: [
        "To the extent the law allows, we are not liable for indirect or consequential losses, such as lost profits, revenue, data or goodwill.",
        "Our total liability for any claim relating to the service is limited to the amount you paid us in the 3 months before the event that caused the claim.",
        "Nothing in these Terms limits liability that cannot be limited under Indian law.",
      ],
    },
    {
      id: "indemnity",
      title: "13. Indemnity",
      body: [
        "You agree to compensate us for claims, losses and costs (including reasonable legal fees) caused by your Inputs, your ads, the claims they make, or your breach of these Terms or the law.",
      ],
    },
    {
      id: "termination",
      title: "14. Cancellation and termination",
      body: [
        "You can cancel your plan at any time from your billing settings. Your plan stays active until the end of the period you've paid for.",
        "We may suspend or close your account if you seriously or repeatedly break these Terms, if the law requires it, or if your payment fails. Where reasonable, we will warn you first.",
        "After your account closes, we delete your files as described in our Privacy Policy. Download anything you want to keep before then.",
      ],
    },
    {
      id: "law",
      title: "15. Governing law and disputes",
      body: [
        `These Terms are governed by the laws of India. Before starting any legal action, please contact us so we can try to resolve the issue. Courts in ${company.jurisdictionCity}, India have exclusive jurisdiction.`,
      ],
    },
    {
      id: "changes",
      title: "16. Changes to these terms",
      body: [
        "We may update these Terms. We will show the new date at the top of this page and email you about important changes. If you keep using the service after a change takes effect, you accept the new Terms.",
      ],
    },
    {
      id: "contact",
      title: "17. Contact",
      body: [
        `Questions about these Terms: ${company.legalEmail}. Complaints can also go to our Grievance Officer at ${company.grievanceOfficer.email}.`,
      ],
    },
  ],
  related: [
    links.privacy,
    links.refunds,
    links.acceptableUse,
    links.aiContentPolicy,
    links.grievance,
  ],
};
