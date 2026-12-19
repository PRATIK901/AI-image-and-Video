import "server-only";

import { timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/env";

/** true when the request comes from our render worker ("Authorization: Bearer <WORKER_SECRET>"). */
export function isWorkerRequest(request: Request) {
  const expected = Buffer.from(`Bearer ${serverEnv.WORKER_SECRET}`);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
