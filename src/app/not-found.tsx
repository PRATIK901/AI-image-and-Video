import { SearchXIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/dashboard/empty-state";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

// Shown for unknown addresses and whenever a page calls notFound() (e.g. a share link that was
// deleted). Next.js adds "noindex" by itself. <main> + <h1> keep it usable with a screen reader.
export default function NotFound() {
  return (
    <main id="main" className="grid flex-1 place-items-center">
      <div className="mx-auto w-full max-w-2xl px-4 py-16">
        <h1 className="sr-only">Page not found</h1>
        <EmptyState
          icon={SearchXIcon}
          title="This page doesn't exist"
          description="The link may be old, mistyped, or the video was removed by its owner."
        >
          <Link href="/" className={buttonVariants()}>
            Go to the home page
          </Link>
        </EmptyState>
      </div>
    </main>
  );
}
