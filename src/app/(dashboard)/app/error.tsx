"use client";

import { useEffect } from "react";
import { LoadError } from "@/components/dashboard/load-error";
import { reportError } from "@/lib/monitoring-client";

// A page of the app failed to load: the menu and the tab bar stay, the page can be retried.
export default function AppPageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    reportError(error);
  }, [error]);
  return <LoadError retry={retry} />;
}
