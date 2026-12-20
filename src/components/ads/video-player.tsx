"use client";

import { LoaderCircleIcon, RotateCcwIcon, VideoOffIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useConnection } from "@/lib/use-connection";
import { playerStarted, playerStopped } from "@/lib/video-in-view";

// A video with the browser's own controls, for watching (ad player, showcase, image studio).
// Says when it is still loading, offers "Try again" when it can't, downloads nothing before
// play on a slow connection, and never plays next to another video.
// The parent gives it its size and needs `relative`.

/** Show "Loading" only after this long, and "slow" after that. */
const loadingAfterMs = 400;
const slowAfterMs = 8000;

type State = "ready" | "waiting" | "loading" | "slow" | "failed";

export function VideoPlayer({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"video">, "ref" | "controls" | "playsInline" | "preload">) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<State>("ready");
  const connection = useConnection();

  // closed while playing: the previews on the page may go on
  useEffect(() => {
    const element = video.current;
    return () => void (element && playerStopped(element));
  }, []);

  const waiting = state === "waiting" || state === "loading" || state === "slow";
  useEffect(() => {
    if (!waiting) return;
    const timers = [
      window.setTimeout(() => setState("loading"), loadingAfterMs),
      window.setTimeout(() => setState("slow"), slowAfterMs),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [waiting]);

  function wait() {
    const element = video.current;
    // readyState 3 = enough to go on playing
    if (element && !element.paused && element.readyState < 3) {
      setState((now) => (now === "ready" ? "waiting" : now));
    }
  }

  function retry() {
    setState("waiting");
    video.current?.load();
    video.current?.play().catch(() => setState((now) => (now === "failed" ? now : "ready")));
  }

  return (
    <>
      <video
        {...props}
        ref={video}
        controls
        playsInline
        preload={connection === "ok" ? "metadata" : "none"}
        onPlay={(event) => {
          playerStarted(event.currentTarget);
          wait();
        }}
        onWaiting={wait}
        onPlaying={() => setState("ready")}
        onCanPlay={() => setState("ready")}
        onPause={(event) => {
          playerStopped(event.currentTarget);
          setState((now) => (now === "failed" ? now : "ready"));
        }}
        onError={() => setState("failed")}
        className={className}
      >
        {children}
      </video>
      {(state === "loading" || state === "slow") && (
        <p
          role="status"
          className="pointer-events-none absolute top-1/2 left-1/2 flex w-max max-w-[90%] -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-sm text-white"
        >
          <LoaderCircleIcon
            aria-hidden
            className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
          />
          {state === "slow" ? "Slow connection, still loading…" : "Loading video…"}
        </p>
      )}
      {state === "failed" && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/75 p-4 text-center text-sm text-white"
        >
          <VideoOffIcon aria-hidden className="size-6" />
          {connection === "offline" ? "You're offline." : "This video couldn't load."}
          <Button type="button" size="sm" variant="secondary" onClick={retry}>
            <RotateCcwIcon aria-hidden />
            Try again
          </Button>
        </div>
      )}
    </>
  );
}
