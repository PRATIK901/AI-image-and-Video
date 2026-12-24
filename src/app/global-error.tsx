"use client";

import { useEffect } from "react";
import { LoadError } from "@/components/dashboard/load-error";
import { reportError } from "@/lib/monitoring-client";
import "./globals.css";

// Shown when even the root layout fails (rare; Next.js file convention). It replaces the whole
// document, so it brings its own <html>, <body> and styles. The error goes to Sentry.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    reportError(error);
  }, [error]);
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="flex min-h-full flex-col">
        <title>Something went wrong</title>
        <main id="main" className="grid flex-1 place-items-center">
          <LoadError retry={retry} />
        </main>
      </body>
    </html>
  );
}
