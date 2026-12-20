"use client";

import { useEffect } from "react";

/**
 * Keeps `--keyboard-inset` (on <html>) at the height the phone's on-screen keyboard covers, so a
 * bottom sheet can sit on top of it instead of behind it. 0 when there is no keyboard.
 */
export function useKeyboardInset() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    const update = () => {
      // zoomed in with two fingers: that's not a keyboard
      const covered =
        viewport.scale > 1.05 ? 0 : window.innerHeight - viewport.height - viewport.offsetTop;
      root.style.setProperty("--keyboard-inset", `${Math.max(0, Math.round(covered))}px`);
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      root.style.removeProperty("--keyboard-inset");
    };
  }, []);
}
