import type { Metadata } from "next";
import { siteConfig } from "@config/site";
import { AppHome } from "@/components/dashboard/app-home";

export const metadata: Metadata = { title: siteConfig.auth.app.label };

// /app — dashboard home. Every section streams in behind its own skeleton.
export default function AppHomePage({ searchParams }: PageProps<"/app">) {
  return <AppHome searchParams={searchParams} />;
}
