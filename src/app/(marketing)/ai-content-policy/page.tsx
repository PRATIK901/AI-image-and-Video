// Template — have a lawyer review before launch.
// /ai-content-policy — text lives in config/legal/ai-content-policy.ts, company details in config/company.ts.

import type { Metadata } from "next";
import { aiContentPolicyDoc } from "@config/legal/ai-content-policy";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: aiContentPolicyDoc.title,
  description: aiContentPolicyDoc.description,
};

export default function AiContentPolicyPage() {
  return <LegalPage doc={aiContentPolicyDoc} />;
}
