"use client";

import { SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { changelogTagLabels, type ChangelogEntry } from "@config/changelog";
import { siteConfig } from "@config/site";
import { markWhatsNewSeen } from "@/app/(dashboard)/app/beta-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// "What's new": opens by itself in the app when there are changelog entries the person hasn't
// seen (picked on the server, see WhatsNew in the app layout). Closing it remembers the newest
// entry on their profile, so it shows once per update, on every device.

const dateLabel = (date: string) =>
  new Date(`${date}T12:00:00+05:30`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });

export function WhatsNewDialog({ entries }: { entries: ChangelogEntry[] }) {
  const [open, setOpen] = useState(true);
  const newest = entries[0];

  function close() {
    setOpen(false);
    // the popup may show again next time if this fails: nothing to tell the person
    if (newest) void markWhatsNewSeen(newest.id);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SparklesIcon aria-hidden className="size-5 text-brand-cyan" />
            What&apos;s new
          </DialogTitle>
          <DialogDescription>The latest changes to {siteConfig.name}.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-5">
          {entries.map((entry) => (
            <li key={entry.id} className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={entry.tag === "new" ? "new" : "secondary"}>
                  {changelogTagLabels[entry.tag]}
                </Badge>
                <span className="text-xs text-muted-foreground">{dateLabel(entry.date)}</span>
              </div>
              <h3 className="font-heading font-semibold">{entry.title}</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {entry.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={siteConfig.links.changelog.href} onClick={close} />}
          >
            All changes
          </Button>
          <Button onClick={close}>Got it</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
