// Template — have a lawyer review before launch.
// /refunds — text lives in config/legal/refunds.ts, company details in config/company.ts.

import { refundsDoc } from "@config/legal/refunds";
import { LegalPage } from "@/components/legal/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: refundsDoc.title,
  description: refundsDoc.description,
  path: "/refunds",
});

export default function RefundsPage() {
  return <LegalPage doc={refundsDoc} />;
}
