// Template — have a lawyer review before launch.
// /terms — text lives in config/legal/terms.ts, company details in config/company.ts.

import type { Metadata } from "next";
import { termsDoc } from "@config/legal/terms";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: termsDoc.title,
  description: termsDoc.description,
};

export default function TermsPage() {
  return <LegalPage doc={termsDoc} />;
}
