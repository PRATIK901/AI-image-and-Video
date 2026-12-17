// Template — have a lawyer review before launch.
// AI Content Policy for /ai-content-policy. Explains labelling under the IT Rules 2021 as amended
// in 2026 (notified 10 Feb 2026, in force from 20 Feb 2026) and the "AI faces only" rule (CLAUDE.md §7.5).

import { company } from "@config/company";
import { siteConfig } from "@config/site";
import type { LegalDoc } from "./types";

const { links } = siteConfig;

export const aiContentPolicyDoc: LegalDoc = {
  title: "AI Content Policy",
  description: `How ${company.brand} labels AI-generated content and protects real people's likeness.`,
  summary: [
    "Everything we generate is AI-generated, and we label it that way — visibly and in the file's metadata.",
    "Our presenters are AI-generated faces and voices, not real people.",
    "We never recreate a real person without their signed consent.",
    "Keep the labels on when you publish, and don't pass AI content off as real.",
  ],
  sections: [
    {
      id: "what",
      title: "1. What is AI-generated content?",
      body: [
        `All videos, voices, presenters and images made with ${company.brand} are created or changed by artificial intelligence. Under India's Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, as amended in 2026, this is "synthetically generated information": audio, visual or audio-visual content made or altered by a computer so that it looks or sounds real.`,
      ],
    },
    {
      id: "labels",
      title: "2. How we label it",
      body: [
        {
          list: [
            "Metadata: every Output file carries metadata and a unique identifier stating that it is AI-generated and was made with our service.",
            "Visible label: Outputs carry a clear AI-generated label or disclosure, as the rules require.",
            "Declaration: when you sign up you confirm that you understand Outputs are AI-generated and agree to keep them labelled.",
            "Records: we keep a record of when each Output was generated and by which account, so its origin can be traced if needed.",
          ],
        },
        "Free trial Outputs also carry a watermark.",
      ],
    },
    {
      id: "your-duties",
      title: "3. When you publish",
      body: [
        {
          list: [
            "Don't remove, crop, blur or edit out the AI label, and don't strip the metadata.",
            "Use the platform's own AI-content disclosure where it offers one (for example Meta's and YouTube's AI labels).",
            "Don't present AI presenters as real customers, real reviews, doctors or experts.",
            "Review every Output for accuracy before publishing — you are responsible for the final ad.",
          ],
        },
      ],
    },
    {
      id: "presenters",
      title: "4. AI presenters, not real people",
      body: [
        "Our presenter library contains AI-generated faces and voices. Any resemblance to a real person is unintended — if you think a presenter looks like you or someone you know, tell us and we'll review and remove it if appropriate.",
        "We never create a digital likeness of a real person (face, body or voice) unless that person has given signed, written consent for the specific use, and the consent can be withdrawn. Uploads of real people's faces or voices for cloning are not allowed without verified consent.",
      ],
    },
    {
      id: "safeguards",
      title: "5. Our safeguards",
      body: [
        {
          list: [
            "Moderation checks on prompts, scripts and uploads before anything is generated.",
            "A script generator designed to avoid fake personal testimonials, medical claims and income claims.",
            "Blocking of content that is sexual, impersonates a real person, creates false documents or records, or deceptively shows real events that didn't happen.",
            "Fast removal of unlawful content once we know about it, within the time limits in the IT Rules.",
          ],
        },
      ],
    },
    {
      id: "limits",
      title: "6. Limits of AI",
      body: [
        "AI can make mistakes — wrong pronunciation, odd hands, product details that don't match, captions out of sync. Check every Output before you use it. AI-generated material may not be protected by copyright in every country.",
      ],
    },
    {
      id: "report",
      title: "7. Report a problem",
      body: [
        `If you find AI content made with ${company.brand} that is unlabelled, misleading or uses someone's likeness without consent, contact our Grievance Officer at ${company.grievanceOfficer.email} or ${company.abuseEmail}.`,
      ],
    },
  ],
  related: [links.acceptableUse, links.terms, links.grievance],
};
