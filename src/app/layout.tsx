import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import { siteConfig } from "@config/site";
import { ConsentBanner } from "@/components/consent/consent-banner";
import { MotionProvider } from "@/components/motion/motion-provider";
import { NavigationProgress } from "@/components/motion/navigation-progress";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

// Body text
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Headings (bold, modern display font)
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  // Defaults for pages without their own (pages use pageMetadata() from src/lib/seo.ts).
  // The share image comes from src/app/opengraph-image.tsx.
  openGraph: {
    siteName: siteConfig.name,
    locale: "en_IN",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // "dark" turns on the dark theme (the site is dark-only for now).
    <html
      lang="en"
      className={`dark ${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <MotionProvider>
          <TooltipProvider>{children}</TooltipProvider>
        </MotionProvider>
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        {/* cookie banner (reads the address: inside Suspense) */}
        <Suspense fallback={null}>
          <ConsentBanner />
        </Suspense>
        <Toaster />
      </body>
    </html>
  );
}
