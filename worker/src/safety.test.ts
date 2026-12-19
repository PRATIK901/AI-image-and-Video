import { describe, expect, it, vi } from "vitest";
import { checkPoster } from "./safety";

const env = { APP_URL: "https://app.example.com", WORKER_SECRET: "s".repeat(64) };
const answer = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("checkPoster", () => {
  it("asks the app with the worker secret, the task and the poster key", async () => {
    const fetcher = answer(200, { allowed: true });
    expect(await checkPoster(env, "task-1", "workspaces/w/renders/v/poster.jpg", fetcher)).toBe(
      true,
    );
    const [url, init] = (fetcher as unknown as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(String(url)).toBe("https://app.example.com/api/worker/safety-check");
    expect(init.headers.authorization).toBe(`Bearer ${env.WORKER_SECRET}`);
    expect(JSON.parse(init.body)).toEqual({
      taskId: "task-1",
      key: "workspaces/w/renders/v/poster.jpg",
    });
  });

  it("says no when the frame was blocked", async () => {
    expect(await checkPoster(env, "t", "k.jpg", answer(200, { allowed: false }))).toBe(false);
  });

  it("throws when the app couldn't check (the task is tried again)", async () => {
    await expect(checkPoster(env, "t", "k.jpg", answer(503, { error: "busy" }))).rejects.toThrow(
      "HTTP 503",
    );
    await expect(checkPoster(env, "t", "k.jpg", answer(200, { ok: 1 }))).rejects.toThrow(
      "unexpected answer",
    );
  });
});
