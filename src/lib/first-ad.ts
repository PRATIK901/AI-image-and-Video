import { toast } from "sonner";

const KEY = "first-ad-celebrated";

/**
 * Confetti and a message for a workspace's first finished ad. Once per workspace in this
 * browser (reloading doesn't repeat it); returns whether it celebrated now.
 */
export function celebrateFirstAd(workspaceId: string): boolean {
  try {
    const key = `${KEY}:${workspaceId}`;
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, "1");
  } catch {
    return false; // no storage (private mode): it would celebrate on every visit
  }
  // Loaded only now: it runs once per workspace, so other page loads never download it.
  void import("@/lib/confetti").then(({ confetti }) => confetti());
  toast.success("Your first ad is ready! 🎉", {
    description: "Press play to watch it, then download it or share the link.",
    duration: 8000,
  });
  return true;
}
