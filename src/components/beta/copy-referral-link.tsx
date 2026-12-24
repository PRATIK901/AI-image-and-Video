"use client";

import { CopyIcon, MessageCircleIcon } from "lucide-react";
import { toast } from "sonner";
import { siteConfig } from "@config/site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** The referral link with "Copy" and "Share on WhatsApp". */
export function CopyReferralLink({ link }: { link: string }) {
  const text = `I make video ads with ${siteConfig.name}. Sign up with my link and we both get bonus credits after your first ad: ${link}`;
  return (
    <div className="space-y-3">
      <Input
        readOnly
        value={link}
        aria-label="Your referral link"
        onFocus={(event) => event.currentTarget.select()}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          className="max-sm:flex-1"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              toast.success("Link copied. Send it to a friend who runs a brand.");
            } catch {
              toast.error("Couldn't copy. Select the link and copy it yourself.");
            }
          }}
        >
          <CopyIcon aria-hidden />
          Copy link
        </Button>
        <Button
          variant="outline"
          className="max-sm:flex-1"
          nativeButton={false}
          render={
            <a
              href={`https://wa.me/?text=${encodeURIComponent(text)}`}
              target="_blank"
              rel="noopener noreferrer"
            />
          }
        >
          <MessageCircleIcon aria-hidden />
          Share on WhatsApp
        </Button>
      </div>
    </div>
  );
}
