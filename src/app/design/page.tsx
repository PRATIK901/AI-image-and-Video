import type { Metadata } from "next";
import { DesignShowcase } from "./design-showcase";

// Hidden review page for the design system: not linked anywhere and
// asks search engines not to index it. Open it directly at /design.
export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

export default function DesignPage() {
  return <DesignShowcase />;
}
