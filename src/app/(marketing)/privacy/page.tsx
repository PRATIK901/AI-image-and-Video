// Template — have a lawyer review before launch.
// /privacy — text lives in config/legal/privacy.ts, company details in config/company.ts.

import { privacyDoc } from "@config/legal/privacy";
import { LegalPage } from "@/components/legal/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: privacyDoc.title,
  description: privacyDoc.description,
  path: "/privacy",
});

export default function PrivacyPage() {
  return <LegalPage doc={privacyDoc} />;
}
