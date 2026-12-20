"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useConnection } from "@/lib/use-connection";

// Tells people in the app when the phone loses its connection (stays until it is back), so
// they know why nothing saves or loads.
const id = "connection";

export function ConnectionToasts() {
  const offline = useConnection() === "offline";
  const wasOffline = useRef(false);

  useEffect(() => {
    if (offline) {
      toast.warning("You're offline. New changes can't be saved until you're back online.", {
        id,
        duration: Infinity,
      });
    } else if (wasOffline.current) {
      toast.success("You're back online.", { id, duration: 4000 });
    }
    wasOffline.current = offline;
  }, [offline]);

  return null;
}
