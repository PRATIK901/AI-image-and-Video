// Template — have a lawyer review before launch.
// /refunds — text lives in config/legal/refunds.ts, company details in config/company.ts.

import type { Metadata } from "next";
import { refundsDoc } from "@config/legal/refunds";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: refundsDoc.title,
  description: refundsDoc.description,
};

export default function RefundsPage() {
  return <LegalPage doc={refundsDoc} />;
}
