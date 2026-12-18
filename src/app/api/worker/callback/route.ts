import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { serverEnv } from "@/lib/env";
import { handleRenderCallback } from "@/server/renders";

// POST /api/worker/callback — the render worker (/worker) calls this after a task ends, with
// "Authorization: Bearer <WORKER_SECRET>" and { "taskId": "<uuid>" }. The app then saves the
// ad's poster and length (src/server/renders.ts). Repeats are harmless.

const bodySchema = z.object({ taskId: z.uuid() });

function isAuthorized(request: Request) {
  const expected = Buffer.from(`Bearer ${serverEnv.WORKER_SECRET}`);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Send { taskId }." }, { status: 400 });
  try {
    return Response.json(await handleRenderCallback(body.data.taskId));
  } catch (cause) {
    console.error(`Render callback for task ${body.data.taskId} failed`, cause);
    return Response.json({ error: "Couldn't save. Please retry." }, { status: 500 });
  }
}
