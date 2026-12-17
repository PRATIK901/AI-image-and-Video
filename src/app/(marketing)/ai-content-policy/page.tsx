// Template — have a lawyer review before launch.
// /ai-content-policy — text lives in config/legal/ai-content-policy.ts, company details in config/company.ts.

import { aiContentPolicyDoc } from "@config/legal/ai-content-policy";
import { LegalPage } from "@/components/legal/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: aiContentPolicyDoc.title,
  description: aiContentPolicyDoc.description,
  path: "/ai-content-policy",
});

export default function AiContentPolicyPage() {
  return <LegalPage doc={aiContentPolicyDoc} />;
}
