// Template — have a lawyer review before launch.
// /acceptable-use — text lives in config/legal/acceptable-use.ts, company details in config/company.ts.

import type { Metadata } from "next";
import { acceptableUseDoc } from "@config/legal/acceptable-use";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: acceptableUseDoc.title,
  description: acceptableUseDoc.description,
};

export default function AcceptableUsePage() {
  return <LegalPage doc={acceptableUseDoc} />;
}
