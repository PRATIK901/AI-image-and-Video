import { beforeEach, describe, expect, it, vi } from "vitest";

// deleteAccount(): the database function, then each workspace's files, then the sign-in, in that
// order; refusals become readable errors; a file problem never stops the deletion.

vi.mock("server-only", () => ({}));
const fake = vi.hoisted(() => ({
  steps: [] as string[],
  rpcResult: {
    data: [] as { workspace_id: string; closed: boolean }[] | null,
    error: null as null | { message: string; details?: string },
  },
  failFilesOf: null as string | null,
  authError: null as null | { status: number; message: string },
}));

vi.mock("@/lib/r2", () => ({
  deleteWorkspaceFiles: async (id: string) => {
    fake.steps.push(`files:${id}`);
    if (id === fake.failFilesOf) throw new Error("R2 is down");
    return 3;
  },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    rpc: async (name: string, args: Record<string, unknown>) => {
      fake.steps.push(`rpc:${name}:${String(args.p_user_id)}:${String(args.p_actor)}`);
      return fake.rpcResult;
    },
    auth: {
      admin: {
        deleteUser: async (id: string) => {
          fake.steps.push(`auth:${id}`);
          return { error: fake.authError };
        },
      },
    },
  }),
}));

const { AccountDeletionError, deleteAccount } = await import("./account-deletion");

beforeEach(() => {
  fake.steps = [];
  fake.rpcResult = {
    data: [
      { workspace_id: "w-free", closed: false },
      { workspace_id: "w-paid", closed: true },
    ],
    error: null,
  };
  fake.failFilesOf = null;
  fake.authError = null;
});

describe("deleteAccount", () => {
  it("deletes the rows, then each workspace's files, then the sign-in", async () => {
    expect(await deleteAccount("u1", { actorId: "admin-1" })).toEqual({
      workspacesDeleted: 1,
      workspacesClosed: 1,
    });
    expect(fake.steps).toEqual([
      "rpc:delete_account:u1:admin-1",
      "files:w-free",
      "files:w-paid",
      "auth:u1",
    ]);
  });

  it("turns the database's refusals into readable errors and stops there", async () => {
    fake.rpcResult = {
      data: null,
      error: { message: "BUSY", details: "Something is still being made." },
    };
    const error = await deleteAccount("u1").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AccountDeletionError);
    expect(error).toMatchObject({ code: "BUSY", message: "Something is still being made." });
    expect(fake.steps).toEqual(["rpc:delete_account:u1:undefined"]);
  });

  it("still deletes the sign-in when a folder can't be deleted (logged), and accepts a second try", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fake.failFilesOf = "w-free";
    await deleteAccount("u1");
    expect(fake.steps.at(-1)).toBe("auth:u1");
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();

    // the sign-in was already gone (an earlier try): fine
    fake.rpcResult = { data: [], error: null };
    fake.authError = { status: 404, message: "User not found" };
    await expect(deleteAccount("u1")).resolves.toEqual({
      workspacesDeleted: 0,
      workspacesClosed: 0,
    });
    fake.authError = { status: 500, message: "boom" };
    await expect(deleteAccount("u1")).rejects.toThrow("Couldn't delete the sign-in");
  });
});
