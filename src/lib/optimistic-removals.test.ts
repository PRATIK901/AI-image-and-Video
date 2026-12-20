import { describe, expect, it, vi } from "vitest";
import { removeOptimistically } from "@/lib/optimistic-removals";

describe("removeOptimistically", () => {
  it("returns the action's own result", async () => {
    expect(await removeOptimistically("a", async () => ({ ok: true }))).toEqual({ ok: true });
    expect(await removeOptimistically("b", async () => ({ error: "Busy." }))).toEqual({
      error: "Busy.",
    });
  });

  it("turns a broken connection into an error for the user", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await removeOptimistically("c", async () => {
      throw new Error("offline");
    });
    expect(result).toEqual({ error: expect.stringContaining("Couldn't delete") });
    log.mockRestore();
  });
});
