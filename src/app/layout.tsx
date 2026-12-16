import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "YourBrand — AI UGC video ads",
  description:
    "Ready-to-run AI UGC video ads for D2C brands, with Indian presenters and Hindi, English and Hinglish voices.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // "dark" turns on the dark theme colours (the site is dark-only).
    <html
      lang="en"
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
