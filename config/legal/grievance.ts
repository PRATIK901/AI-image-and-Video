// Template — have a lawyer review before launch.
// Grievance Officer page for /grievance (IT Rules 2021 as amended in 2026, DPDP Rules 2025).
// TODO: confirm the response timelines below against the notified rule text with your lawyer —
// published summaries of the 2026 amendment differ on the exact grievance deadlines.

import { company } from "@config/company";
import { siteConfig } from "@config/site";
import type { LegalDoc } from "./types";

const { links } = siteConfig;

/** How fast complaints are handled. Shown on the page; change here only. */
export const grievanceTimelines = {
  acknowledgeHours: 24,
  resolveDays: 7,
  /** Non-consensual intimate images and deepfakes of a real person. */
  urgentHours: 2,
};

const t = grievanceTimelines;

export const grievanceDoc: LegalDoc = {
  title: "Grievance Officer",
  description: `How to raise a complaint with ${company.brand} and how quickly we respond.`,
  sections: [
    {
      id: "who",
      title: "1. Who can complain",
      body: [
        `Anyone — customers and non-customers — can raise a complaint about ${company.brand}, content made with our service, or how we handle personal data. This officer is appointed under the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 (as amended) and the Digital Personal Data Protection Rules, 2025.`,
      ],
    },
    {
      id: "what",
      title: "2. What you can complain about",
      body: [
        {
          list: [
            "Content that breaks our Acceptable Use or AI Content policies, or Indian law.",
            "Use of your face, voice or name without consent, deepfakes, or intimate images shared without consent.",
            "AI-generated content that isn't labelled as AI-generated.",
            "Your personal data: access, correction, erasure, withdrawing consent or a data breach.",
            "Billing, refunds or account decisions you disagree with.",
          ],
        },
      ],
    },
    {
      id: "how",
      title: "3. How to file a complaint",
      body: [
        "Email the Grievance Officer with:",
        {
          list: [
            "your name and how to contact you;",
            "what the complaint is about, with links, job IDs or screenshots;",
            "for likeness complaints, proof that you are the person shown (or authorised by them);",
            "what you would like us to do.",
          ],
        },
        "Complaints can be written in English or Hindi.",
      ],
    },
    {
      id: "timelines",
      title: "4. How quickly we respond",
      body: [
        {
          list: [
            `We acknowledge every complaint within ${t.acknowledgeHours} hours.`,
            `We aim to resolve complaints within ${t.resolveDays} days of receiving them, and always within the time limit set by law.`,
            `Complaints about intimate images shared without consent, or deepfakes impersonating a real person, are treated as urgent: we act to remove or disable access within ${t.urgentHours} hours.`,
            "Personal data requests are answered within the time the DPDP Rules require (and in any case within 90 days).",
          ],
        },
      ],
    },
    {
      id: "escalation",
      title: "5. If you're not satisfied",
      body: [
        "For personal data complaints, after using our grievance process you may approach the Data Protection Board of India. For other matters you may use the remedies available under the IT Act, 2000, the Consumer Protection Act, 2019 or other applicable law.",
      ],
    },
  ],
  related: [links.privacy, links.acceptableUse, links.aiContentPolicy, links.contact],
};
