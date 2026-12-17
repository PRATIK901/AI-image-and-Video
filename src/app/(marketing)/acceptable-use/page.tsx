// Template — have a lawyer review before launch.
// /acceptable-use — text lives in config/legal/acceptable-use.ts, company details in config/company.ts.

import { acceptableUseDoc } from "@config/legal/acceptable-use";
import { LegalPage } from "@/components/legal/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: acceptableUseDoc.title,
  description: acceptableUseDoc.description,
  path: "/acceptable-use",
});

export default function AcceptableUsePage() {
  return <LegalPage doc={acceptableUseDoc} />;
}
