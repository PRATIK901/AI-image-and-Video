import type { ShowcaseTier } from "@config/showcase";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Standard / HD / Premium label with the matching badge colour.
const variants = { Standard: "fast", HD: "hd", Premium: "premium" } as const;

type TierBadgeProps = {
  tier: ShowcaseTier;
  /** On top of a video: adds a dark backing so the tinted badges stay readable. */
  onVideo?: boolean;
};

export function TierBadge({ tier, onVideo = false }: TierBadgeProps) {
  return (
    <Badge
      variant={variants[tier]}
      // Premium already has a solid gradient background; the others are see-through.
      className={cn(onVideo && tier !== "Premium" && "bg-black/60 backdrop-blur-md")}
    >
      {tier}
    </Badge>
  );
}
