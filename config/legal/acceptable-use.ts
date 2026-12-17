// Template — have a lawyer review before launch.
// Acceptable Use Policy for /acceptable-use. The script generator and moderation checks
// (CLAUDE.md rules 5–6) must enforce the same rules.

import { company } from "@config/company";
import { siteConfig } from "@config/site";
import type { LegalDoc } from "./types";

const { links } = siteConfig;

export const acceptableUseDoc: LegalDoc = {
  title: "Acceptable Use Policy",
  description: `What you may and may not create with ${company.brand}.`,
  summary: [
    "Make honest ads for real products you're allowed to sell.",
    "Never use a real person's face, voice or name without their written consent — no deepfakes.",
    "No adult, hateful, violent or illegal content, and no misleading health, income or product claims.",
    "We check requests before generating and can block requests or close accounts that break these rules.",
  ],
  sections: [
    {
      id: "purpose",
      title: "1. Why this policy exists",
      body: [
        `${company.brand} makes realistic AI video. That's powerful, and it can be misused. This policy is part of our Terms of Service and applies to every Input you give us and every Output you create or publish.`,
      ],
    },
    {
      id: "people",
      title: "2. Real people and likeness",
      body: [
        {
          list: [
            "Don't upload, recreate or imitate any real person's face, body, voice or name — including celebrities, influencers, politicians, employees or customers — unless you have their signed, written consent for that specific use and can show it to us on request.",
            "No deepfakes: don't create content that makes a real person appear to say or do something they didn't.",
            "Don't present our AI presenters as real people, real customers, doctors, experts or celebrities.",
            "Don't impersonate a person, brand, government body or organisation, or create fake news reports, documents or official notices.",
          ],
        },
      ],
    },
    {
      id: "banned",
      title: "3. Banned content",
      body: [
        "Don't create content that is:",
        {
          list: [
            "Sexual or adult: nudity, sexual content or sexualised presenters. Any content sexualising minors is strictly forbidden and will be reported to the authorities.",
            "Hateful or harassing: content that attacks or demeans people based on religion, caste, race, ethnicity, gender, sexual orientation, disability, nationality or similar.",
            "Violent or dangerous: threats, glorifying violence, terrorism, self-harm, or instructions for weapons or dangerous acts.",
            "Illegal or for restricted products: drugs, weapons, tobacco and vapes, alcohol where advertising is banned, gambling or betting, counterfeit goods, or anything banned under Indian law.",
            "Defamatory, obscene, invasive of someone's privacy, or infringing copyright, trademarks or other rights.",
            "Threatening the unity, integrity, security or sovereignty of India, public order, or friendly relations with other countries.",
          ],
        },
      ],
    },
    {
      id: "claims",
      title: "4. Misleading and harmful claims",
      body: [
        "Ads must be honest. Don't create content with:",
        {
          list: [
            "Health or medical claims: that a product cures, treats or prevents a disease, replaces medical advice, causes guaranteed weight loss, or works like a medicine — including claims banned under the Drugs and Magic Remedies (Objectionable Advertisements) Act, 1954.",
            "Income or financial claims: get-rich-quick promises, guaranteed returns, crypto or investment schemes, loan or credit offers that are not properly licensed.",
            'Fake testimonials: an AI presenter claiming personal experience they can\'t have ("I used this for 30 days and…"), invented reviews, ratings or "as seen on" claims.',
            "False product claims: features, results, prices, discounts or certifications the product doesn't really have, or fake urgency (countdowns that never end, fake stock limits).",
            "Misleading election or political content, or content about elections created to deceive voters.",
          ],
        },
        "Our script generator is built to avoid these claims, but you are responsible for the final script and for following the ASCI Code and advertising rules where you publish.",
      ],
    },
    {
      id: "labels",
      title: "5. AI labels",
      body: [
        "Don't remove, crop out, hide or edit the AI-generated label or metadata on any Output, and don't publish Outputs in a way that pretends they are real footage. See our AI Content Policy.",
      ],
    },
    {
      id: "platform",
      title: "6. Using the platform fairly",
      body: [
        {
          list: [
            "Don't try to get around our safety checks, credit limits, watermarks or rate limits.",
            "Don't share accounts outside your team, create multiple free trials, or resell access without an agency agreement with us.",
            "Don't hack, overload, scrape or reverse-engineer the service, or use it to build a competing product or AI training dataset.",
            "Don't upload malware or use the service for spam.",
          ],
        },
      ],
    },
    {
      id: "enforcement",
      title: "7. How we enforce this",
      body: [
        "We automatically check prompts, scripts and uploads before generating, and we may review content flagged by our systems or reported by others. If something breaks this policy we may, depending on how serious it is:",
        {
          list: [
            "block the request (no credits are used);",
            "remove or disable access to the content;",
            "warn you, suspend or permanently close your account without refund;",
            "preserve information and report it to law enforcement where the law requires.",
          ],
        },
        "Where the law requires us to remove content quickly, we will act within the legal time limits.",
      ],
    },
    {
      id: "report",
      title: "8. Report misuse",
      body: [
        `Seen content made with ${company.brand} that breaks these rules, or that uses your face or voice without consent? Email ${company.abuseEmail} or our Grievance Officer at ${company.grievanceOfficer.email} with a link and details. Complaints about your own likeness or intimate images are handled as urgent.`,
      ],
    },
  ],
  related: [links.aiContentPolicy, links.terms, links.grievance],
};
