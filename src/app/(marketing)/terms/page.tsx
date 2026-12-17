// Template — have a lawyer review before launch.
// /terms — text lives in config/legal/terms.ts, company details in config/company.ts.

import { termsDoc } from "@config/legal/terms";
import { LegalPage } from "@/components/legal/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: termsDoc.title,
  description: termsDoc.description,
  path: "/terms",
});

export default function TermsPage() {
  return <LegalPage doc={termsDoc} />;
}
