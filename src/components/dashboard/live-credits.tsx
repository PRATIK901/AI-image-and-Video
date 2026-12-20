"use client";

import { AnimatedNumber } from "@/components/motion/animated-number";
import { useLiveCredits } from "@/lib/use-live-credits";

/** The credit balance as a live number that counts up or down when it changes. */
export function LiveCredits({
  workspaceId,
  initial,
  name,
}: {
  workspaceId: string;
  initial: number;
  /** Different for every place on a page (see useLiveCredits). */
  name: string;
}) {
  return <AnimatedNumber value={useLiveCredits(workspaceId, initial, name)} />;
}
