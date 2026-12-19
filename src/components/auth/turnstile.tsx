"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

// Cloudflare Turnstile, the free "are you human" check (usually just a tick, no puzzles).
// Explicit rendering: https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/
// A token works once and for 5 minutes: change `resetKey` after every use to get a new one.

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
      theme: "light" | "dark" | "auto";
      size: "normal" | "flexible" | "compact";
    },
  ) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export function Turnstile({
  siteKey,
  onToken,
  resetKey,
}: {
  siteKey: string;
  /** The new token, or null when it expired or the check failed. */
  onToken: (token: string | null) => void;
  /** Change it to clear the used token and run the check again. */
  resetKey: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const callback = useRef(onToken);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    callback.current = onToken;
  }, [onToken]);

  // Draw the widget once the script is there; remove it when the form goes away.
  useEffect(() => {
    const api = window.turnstile;
    if (!loaded || !api || !container.current) return;
    const id = api.render(container.current, {
      sitekey: siteKey,
      callback: (token) => callback.current(token),
      "expired-callback": () => callback.current(null),
      "error-callback": () => callback.current(null),
      theme: "dark",
      size: "flexible",
    });
    widget.current = id;
    return () => {
      api.remove(id);
      widget.current = null;
    };
  }, [loaded, siteKey]);

  // A used token can't be sent again: ask for a new one.
  useEffect(() => {
    if (resetKey === 0 || !widget.current) return;
    callback.current(null);
    window.turnstile?.reset(widget.current);
  }, [resetKey]);

  return (
    <>
      <Script src={SCRIPT_URL} strategy="afterInteractive" onReady={() => setLoaded(true)} />
      <div ref={container} className="min-h-16" />
    </>
  );
}
