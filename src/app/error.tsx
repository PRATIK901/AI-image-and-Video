"use client";

import { useEffect } from "react";
import { LoadError } from "@/components/dashboard/load-error";

// Shown instead of a page that failed to load (Next.js file convention). /app has its own
// error.tsx, which keeps the menu and the tab bar on the screen.
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main id="main" className="grid flex-1 place-items-center">
      <LoadError retry={retry} />
    </main>
  );
}
