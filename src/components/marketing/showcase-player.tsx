"use client";

import { ArrowRightIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { languageCodes, showcaseContent, type ShowcaseItem } from "@config/showcase";
import { siteConfig } from "@config/site";
import { VideoPlayer } from "@/components/ads/video-player";
import { TierBadge } from "@/components/marketing/tier-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { posterSrc } from "@/lib/poster";

type ShowcasePlayerProps = {
  /** The ad to show. Kept while closing so the fade-out still has content. */
  item: ShowcaseItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// Modal player: the ad with sound and controls, its hook, the presenter and a
// "Make one like this" button that starts sign-up with this ad as a template.
export function ShowcasePlayer({ item, open, onOpenChange }: ShowcasePlayerProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-3xl">
        {item && (
          <div className="grid md:grid-cols-[auto_1fr]">
            <div className="relative grid place-items-center bg-black md:rounded-l-2xl">
              {/* Opened by a click, so browsers allow it to start with sound. Captions: the
                  player's CC button (WebVTT from config/showcase.ts). */}
              <VideoPlayer
                key={item.id}
                src={item.video}
                poster={posterSrc(item.poster, 828)}
                autoPlay
                className="max-h-[45dvh] w-auto max-w-full md:max-h-[80dvh]"
                style={{ aspectRatio: item.aspect.replace(":", " / ") }}
              >
                <track
                  kind="captions"
                  src={item.captions}
                  srcLang={languageCodes[item.language]}
                  label={`${item.language} captions`}
                  default
                />
                Your browser can&apos;t play this video.
              </VideoPlayer>
            </div>

            <div className="flex flex-col gap-5 p-5 sm:p-6 md:w-80">
              <div className="pr-8">
                <DialogTitle className="text-xl font-bold">{item.title}</DialogTitle>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <TierBadge tier={item.tier} />
                  <Badge variant="secondary">{item.category}</Badge>
                  <Badge variant="secondary">{item.language}</Badge>
                  <Badge variant="secondary">{item.aspect}</Badge>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Hook
                </p>
                <DialogDescription
                  lang={languageCodes[item.language]}
                  className="mt-1.5 text-lg leading-snug font-semibold text-foreground"
                >
                  “{item.hook}”
                </DialogDescription>
              </div>

              <div className="flex items-center gap-3">
                <Avatar className="size-10">
                  <AvatarFallback className="bg-surface-elevated text-xs font-semibold">
                    {item.presenter.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-xs text-muted-foreground">Presenter</p>
                  <p className="font-medium">{item.presenter} · AI presenter</p>
                </div>
              </div>

              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <SparklesIcon aria-hidden className="size-3.5 text-brand-violet" />
                AI-generated sample ad
              </p>

              {/* Pinned to the bottom on phones so it's always visible */}
              <div className="sticky bottom-0 -mx-5 mt-auto -mb-5 bg-popover/95 p-5 pt-3 backdrop-blur sm:-mx-6 sm:-mb-6 sm:px-6 md:static md:m-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
                <Button
                  size="lg"
                  nativeButton={false}
                  render={
                    <Link
                      href={`${siteConfig.auth.signup.href}?template=${encodeURIComponent(item.id)}`}
                    />
                  }
                  className="w-full"
                >
                  {showcaseContent.modalCta}
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
