// Template — have a lawyer review before launch.
// Privacy Policy for /privacy (India's Digital Personal Data Protection Act, 2023 and DPDP Rules, 2025).
// TODO: check the list of service providers and retention periods against what is really used.

import { consentContent, consentCookie } from "@config/analytics";
import { company } from "@config/company";
import { siteConfig } from "@config/site";
import type { LegalDoc } from "./types";

const { links } = siteConfig;
const officer = company.grievanceOfficer;

export const privacyDoc: LegalDoc = {
  title: "Privacy Policy",
  description: `How ${company.brand} collects, uses and protects personal data, and the rights you have over it.`,
  summary: [
    "We collect what we need to run your account and make your ads — nothing more.",
    "We never sell your personal data, and we don't use your uploads to train our own AI models.",
    "Your files are sent to the AI and cloud providers that make the ads, under strict contracts.",
    `You can download or delete your data at any time in Settings → Your data, or by emailing ${officer.email}.`,
  ],
  sections: [
    {
      id: "who",
      title: "1. Who we are",
      body: [
        `${company.legalName} ("${company.brand}", "we") is the Data Fiduciary for the personal data described here, under India's Digital Personal Data Protection Act, 2023 ("DPDP Act"). Our registered office is ${company.registeredAddress}.`,
        "Our customers are businesses. When a business uploads data about other people (for example a team member's email), that business is responsible for having the right to share it with us.",
      ],
    },
    {
      id: "collect",
      title: "2. What we collect",
      body: [
        {
          list: [
            "Account data: name, email address, company name, sign-in details (Google or one-time email code).",
            "Billing data: plan, invoices, GSTIN and billing address. Card or UPI details are handled by our payment partner, not stored by us.",
            "Content: product links, photos, logos, scripts and other Inputs you provide, and the ads and images we generate (Outputs).",
            "Usage data: features used, generations, credit history, device and browser type, IP address and approximate location (country), used for security, fraud prevention and to show prices in the right currency.",
            "Messages: what you send us through the contact form, email or support chat.",
          ],
        },
        "We don't need, and ask you not to upload, sensitive data such as health, financial or government ID information, or photos of real people.",
      ],
    },
    {
      id: "use",
      title: "3. How we use it",
      body: [
        {
          list: [
            "To create your account, make your ads and images, and store them for you.",
            "To process payments, send invoices and manage credits.",
            "To check requests against our Acceptable Use and AI Content policies, prevent abuse and keep the service secure.",
            "To send service emails (job finished, billing, policy changes). Marketing emails only with your consent; you can unsubscribe at any time.",
            "To understand how the service is used and improve it, using analytics.",
            "To meet legal duties, such as tax records, labelling AI content and answering lawful requests from authorities.",
          ],
        },
        "We process your data based on your consent (given at sign-up and for marketing) and for legitimate uses allowed by the DPDP Act, such as providing a service you asked for and meeting legal obligations.",
      ],
    },
    {
      id: "ai-training",
      title: "4. AI models and your content",
      body: [
        "To make your ads, your Inputs (text, product images) are sent to third-party AI model providers through their APIs. We use them only to generate your Output.",
        "We do not use your Inputs or Outputs to train our own AI models, and we choose providers whose API terms do not allow them to train on customer content. TODO: confirm each provider's data-use terms before launch.",
      ],
    },
    {
      id: "sharing",
      title: "5. Who we share it with",
      body: [
        "We never sell personal data. We share it only with service providers that help us run the service, under contracts that require them to protect it:",
        {
          list: [
            "AI model providers (for example fal.ai, Prodia and OpenRouter) — to generate scripts, voices, videos and images.",
            "Hosting and storage (for example Vercel, Supabase, Cloudflare R2, Railway) — to run the app and store files.",
            "Email, analytics and error tracking (for example Resend, PostHog, Sentry).",
            "Our payment partner — to take payments.",
          ],
        },
        "We may also share data when the law requires it, to protect our rights or users' safety, or as part of a merger or sale of the business (with the same protections).",
      ],
    },
    {
      id: "transfers",
      title: "6. Where your data is stored",
      body: [
        "Some of our providers store or process data outside India. We transfer data abroad only as allowed under the DPDP Act and any restrictions notified by the Government of India.",
      ],
    },
    {
      id: "retention",
      title: "7. How long we keep it",
      body: [
        {
          list: [
            "Account data: while your account is open.",
            "Inputs and Outputs: while your account is open, or until you delete them. Deleted files are removed from our storage within 30 days.",
            "Billing and tax records: as long as Indian tax law requires (usually 8 years).",
            "Security logs: up to 1 year, or longer where the law requires.",
          ],
        },
        "You can delete your account yourself in Settings → Your data. It deletes your account details, Inputs, Outputs and their files at once; database backups that still contain them are replaced within 30 days. We keep only what the law requires: the record of your payments (amount, date, invoice and the business details on it) and a one-way code of your email so the free trial isn't given twice.",
        "When you close your account we delete or anonymise your personal data unless we must keep it by law. Under the DPDP Rules, we may erase data of inactive accounts after the legally required period and will notify you before doing so.",
      ],
    },
    {
      id: "security",
      title: "8. Security",
      body: [
        "We use encryption in transit, access controls, row-level security in our database and least-privilege access for staff. Secret keys never reach your browser. If a personal data breach affects you, we will inform you and the Data Protection Board of India as the law requires.",
      ],
    },
    {
      id: "rights",
      title: "9. Your rights",
      body: [
        "Under the DPDP Act you can:",
        {
          list: [
            "Get a summary of the personal data we hold about you and how it is used (Settings → Your data → Download my data gives you a copy).",
            "Correct, complete or update your data.",
            "Ask us to erase your data (some records we must keep by law).",
            "Withdraw consent at any time — this doesn't affect what was done before.",
            "Nominate another person to exercise your rights if you die or become unable to.",
            "Complain to our Grievance Officer, and then to the Data Protection Board of India.",
          ],
        },
        `To use these rights, email ${officer.email}. We will reply within the time the law requires (and in any case within 90 days).`,
      ],
    },
    {
      id: "cookies",
      title: "10. Cookies",
      body: [
        "We use essential cookies to keep you signed in and secure. These are always on, because the service can't work without them.",
        {
          list: [
            `Analytics (PostHog): only if you choose "${consentContent.accept}" in the cookie banner. We then record which pages you visit and which features you use (for example "made an ad", "downloaded a video"), linked to a random account id, never your name or email. Addresses are stored without their query details, and we ask PostHog not to keep your IP address. If you choose "${consentContent.reject}", no analytics code is loaded and nothing is sent.`,
            "Error reports (Sentry): when something breaks, we send a technical report (what failed, browser type, the page address without its query details) so we can fix it. It is not a tracking cookie, and we remove names, email addresses, passwords, keys and other personal data before it is sent.",
          ],
        },
        `Your choice is kept in a cookie for ${consentCookie.maxAgeDays} days. You can change it at any time with "${consentContent.settingsLink}" at the bottom of every page (or in Settings when signed in). You can also block cookies in your browser, but parts of the service may stop working.`,
      ],
    },
    {
      id: "children",
      title: "11. Children",
      body: [
        "The service is for businesses and adults. We don't knowingly collect data from anyone under 18. If you believe a child has given us data, contact us and we will delete it.",
      ],
    },
    {
      id: "changes",
      title: "12. Changes",
      body: [
        "We will update the date at the top when this policy changes, and email you about important changes.",
      ],
    },
    {
      id: "contact",
      title: "13. Contact and grievances",
      body: [
        `Grievance Officer: ${officer.name}, ${officer.email}, ${officer.phone}. Postal address: ${company.registeredAddress}.`,
      ],
    },
  ],
  related: [links.terms, links.grievance, links.aiContentPolicy],
};
