// Template — have a lawyer review before launch.
// /privacy — text lives in config/legal/privacy.ts, company details in config/company.ts.

import type { Metadata } from "next";
import { privacyDoc } from "@config/legal/privacy";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: privacyDoc.title,
  description: privacyDoc.description,
};

export default function PrivacyPage() {
  return <LegalPage doc={privacyDoc} />;
}
