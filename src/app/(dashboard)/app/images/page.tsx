import { ImageIcon } from "lucide-react";
import type { Metadata } from "next";
import { appTitle } from "@config/app";
import { creditCosts } from "@config/pricing";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";

export const metadata: Metadata = { title: appTitle("images") };

export default function ImageStudioPage() {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("images")}
        description="Studio-quality product photos, made with AI."
      />
      <EmptyState
        icon={ImageIcon}
        title="Image studio is coming soon"
        description={`Turn one product photo into a set of 4 lifestyle and studio shots for ${creditCosts.imageSet.credits} credits. Every image is labelled as AI-generated.`}
      />
    </PageContainer>
  );
}
