import { z } from "zod";
import { checkRenderPoster } from "@/server/renders";
import { isWorkerRequest } from "@/server/worker-auth";

// POST /api/worker/safety-check — the render worker (/worker) asks, before saving a finished
// ad, whether its poster frame passes the output safety check. "Authorization: Bearer
// <WORKER_SECRET>" and { "taskId": "<uuid>", "key": "<the poster's R2 key>" }.
// Answers { allowed: true | false }; 5xx = couldn't check (the worker tries the task again).

const bodySchema = z.object({ taskId: z.uuid(), key: z.string().min(1).max(500) });

export async function POST(request: Request) {
  if (!isWorkerRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Send { taskId, key }." }, { status: 400 });
  try {
    const checked = await checkRenderPoster(body.data.taskId, body.data.key);
    if (checked.result === "ignored") {
      return Response.json({ error: checked.reason }, { status: 409 });
    }
    return Response.json({ allowed: checked.allowed });
  } catch (cause) {
    console.error(`Safety check for task ${body.data.taskId} failed`, cause);
    return Response.json({ error: "Couldn't check. Please retry." }, { status: 503 });
  }
}
