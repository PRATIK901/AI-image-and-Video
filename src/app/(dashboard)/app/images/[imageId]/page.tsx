import { ImageOffIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { appHref, appTitle } from "@config/app";
import {
  brandKitDefaults,
  captionFontIds,
  endCardInk,
  type CaptionFontId,
} from "@config/brand-kit";
import { captionFontFamily } from "@/components/brand-kit/caption-fonts";
import { EmptyState } from "@/components/dashboard/empty-state";
import { BackLink, PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { CreativeSkeleton } from "@/components/dashboard/skeletons";
import { Reveal } from "@/components/motion/page-transition";
import { CreativeEditor } from "@/components/images/creative-editor";
import { Button } from "@/components/ui/button";
import { publicUrlOrNull } from "@/lib/r2";
import { closestShape } from "@/lib/studio";
import { getAppContext, getStudioImage, listBrandKits } from "@/server/dashboard";

export const metadata: Metadata = { title: `Ad creative maker · ${appTitle("images")}` };

async function Editor({ params }: { params: PageProps<"/app/images/[imageId]">["params"] }) {
  const { imageId } = await params;
  const { workspace } = await getAppContext();
  const [item, kits] = await Promise.all([
    getStudioImage(workspace.id, imageId),
    listBrandKits(workspace.id),
  ]);
  if (!item) notFound();
  const url = publicUrlOrNull(item.storage_key);
  if (item.kind === "video" || item.status !== "ready" || !url) {
    return (
      <EmptyState
        icon={ImageOffIcon}
        title="This can't be edited"
        description="Only finished images can become ad creatives."
      >
        <Button variant="outline" nativeButton={false} render={<Link href={appHref("images")} />}>
          Back to the gallery
        </Button>
      </EmptyState>
    );
  }

  const kit = kits.find((row) => row.is_default) ?? kits[0] ?? null;
  const fontId = (captionFontIds as readonly string[]).includes(kit?.font ?? "")
    ? (kit!.font as CaptionFontId)
    : brandKitDefaults.font;
  return (
    <CreativeEditor
      workspaceId={workspace.id}
      image={{
        id: item.id,
        url,
        productName: item.products?.name ?? null,
        shape:
          item.aspect === "1:1" || item.aspect === "4:5" || item.aspect === "9:16"
            ? item.aspect
            : closestShape(item.width, item.height),
      }}
      brand={{
        colors: {
          primary: kit?.primary_color ?? brandKitDefaults.primaryColor,
          secondary: kit?.secondary_color ?? brandKitDefaults.secondaryColor,
          accent: kit?.accent_color ?? brandKitDefaults.accentColor,
          light: endCardInk.light,
          dark: endCardInk.dark,
        },
        font: captionFontFamily[fontId],
        logoUrl: publicUrlOrNull(kit?.logo_key ?? kit?.logo_dark_key),
        cta: kit?.cta_text ?? brandKitDefaults.ctaText,
      }}
    />
  );
}

// /app/images/<id> — the ad creative maker for one gallery image.
export default function CreativePage({ params }: PageProps<"/app/images/[imageId]">) {
  return (
    <PageContainer>
      <BackLink href={appHref("images")}>Image studio</BackLink>
      <PageHeader
        title="Ad creative maker"
        description="Add your headline, offer, badge, button and logo, then export for feed and stories."
      />
      <Reveal fallback={<CreativeSkeleton />}>
        <Editor params={params} />
      </Reveal>
    </PageContainer>
  );
}
