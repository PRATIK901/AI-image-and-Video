"use client";

import { useRemoved } from "@/lib/optimistic-removals";

/** A list item (<li>) that disappears as soon as its thing is deleted (optimistic-removals.ts). */
export function RemovableItem({ id, ...props }: { id: string } & React.ComponentProps<"li">) {
  return useRemoved(id) ? null : <li {...props} />;
}
