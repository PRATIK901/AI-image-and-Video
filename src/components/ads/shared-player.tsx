"use client";

import { useState } from "react";
import { AdPlayer } from "@/components/ads/ad-player";
import type { SharedVersion } from "@/server/shared-ads";

// The player of the public share page (/v/<id>): every finished version of the ad, chosen by
// the chips, in any of its formats. No downloads here: the page is view-only.
export function SharedPlayer({ versions }: { versions: SharedVersion[] }) {
  const [selected, setSelected] = useState(versions[0]?.id ?? "");
  return <AdPlayer items={versions} selectedId={selected} onSelect={setSelected} />;
}
