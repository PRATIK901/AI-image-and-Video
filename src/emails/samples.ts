import type { EmailProps, EmailTemplateId } from "./index";

// Example props for every template: the admin preview (/admin/emails) and the tests use them.

export const emailSamples: { [T in EmailTemplateId]: EmailProps<T> } = {
  welcome: { firstName: "Priya", workspaceName: "Glow Labs", trialGranted: true },
  "ad-ready": {
    adId: "00000000-0000-4000-8000-000000000051",
    adName: "Vitamin C serum — Diwali",
    productName: "Glow Labs Vitamin C Serum",
    readyCount: 3,
    formats: ["9:16", "4:5", "1:1"],
    thumbnailUrl: null,
  },
  "ad-failed": {
    adId: "00000000-0000-4000-8000-000000000051",
    adName: "Vitamin C serum — Diwali",
    failedCount: 1,
    readyCount: 2,
    creditsRefunded: 50,
  },
  "low-credits": { workspaceName: "Glow Labs", balance: 150 },
  "plan-activated": {
    workspaceName: "Glow Labs",
    planName: "Growth",
    credits: 5500,
    periodEnd: "2027-01-19T10:00:00.000Z",
    amountMinor: 499900,
    currency: "INR",
    reference: "UTR412345678901",
  },
  "monthly-summary": {
    workspaceName: "Glow Labs",
    month: "November 2026",
    adsReady: 12,
    imagesReady: 20,
    creditsUsed: 3100,
    balance: 2400,
    planName: "Growth",
    nextExpiry: { credits: 900, date: "2027-01-19T10:00:00.000Z" },
  },
};
