import { S3Client } from "@aws-sdk/client-s3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const {
  deleteObject,
  deletePrefix,
  deleteWorkspaceFiles,
  getObjectInfo,
  getPublicUrl,
  getSignedUploadUrl,
  uploadBuffer,
  uploadFromUrl,
} = await import("@/lib/r2");

type Sent = { constructor: { name: string }; input: Record<string, unknown> };
let sent: Sent[] = [];

beforeEach(() => {
  sent = [];
  vi.stubEnv("R2_ACCOUNT_ID", "acc123");
  vi.stubEnv("R2_ACCESS_KEY_ID", "test-access-key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "test-secret");
  vi.stubEnv("R2_BUCKET", "media");
  vi.stubEnv("R2_PUBLIC_URL", "https://cdn.example.com/");
  // Catch every request to R2 instead of sending it.
  vi.spyOn(S3Client.prototype, "send").mockImplementation(async (command: unknown) => {
    sent.push(command as Sent);
    return {};
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("getPublicUrl", () => {
  it("joins the public address and the key, escaping odd characters", () => {
    expect(getPublicUrl("presenters/riya ok.png")).toBe(
      "https://cdn.example.com/presenters/riya%20ok.png",
    );
  });
});

describe("getSignedUploadUrl", () => {
  it("signs a PUT to the bucket with the exact type and size, valid 5 minutes", async () => {
    const signed = await getSignedUploadUrl({
      key: "workspaces/w/logos/a.png",
      contentType: "image/png",
      size: 1234,
    });
    const url = new URL(signed.url);
    expect(url.host).toBe("media.acc123.r2.cloudflarestorage.com");
    expect(url.pathname).toBe("/workspaces/w/logos/a.png");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host");
    // Checksum fields would make browser uploads fail.
    expect([...url.searchParams.keys()].some((name) => name.includes("checksum"))).toBe(false);
    expect(signed.headers).toEqual({ "Content-Type": "image/png" });
  });
});

describe("writing files", () => {
  it("uploadBuffer saves bytes with type, long caching and the AI label", async () => {
    const file = await uploadBuffer("workspaces/w/renders/v/thumb.jpg", new Uint8Array([1, 2]), {
      contentType: "image/jpeg",
      aiGenerated: true,
    });
    expect(file).toEqual({
      key: "workspaces/w/renders/v/thumb.jpg",
      url: "https://cdn.example.com/workspaces/w/renders/v/thumb.jpg",
    });
    expect(sent[0]!.constructor.name).toBe("PutObjectCommand");
    expect(sent[0]!.input).toMatchObject({
      Bucket: "media",
      Key: "workspaces/w/renders/v/thumb.jpg",
      ContentType: "image/jpeg",
      CacheControl: "public, max-age=31536000, immutable",
      Metadata: { "ai-generated": "true" },
    });
  });

  it("uploadFromUrl streams a provider file into R2", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(new Uint8Array(2048), { headers: { "content-type": "video/mp4" } }),
      ),
    );
    const file = await uploadFromUrl("https://fal.media/out.mp4", "workspaces/w/renders/v/a.mp4", {
      aiGenerated: true,
    });
    expect(file.size).toBe(2048);
    expect(sent[0]!.input).toMatchObject({
      Key: "workspaces/w/renders/v/a.mp4",
      ContentType: "video/mp4",
      Metadata: { "ai-generated": "true" },
    });
  });

  it("uploadFromUrl refuses non-https links and files over the limit", async () => {
    await expect(uploadFromUrl("http://x/a.mp4", "k", { aiGenerated: true })).rejects.toThrow(
      /https/,
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(new Uint8Array(5000))),
    );
    await expect(
      uploadFromUrl("https://fal.media/big.mp4", "k", { aiGenerated: true, maxBytes: 1000 }),
    ).rejects.toThrow(/too big/);
  });
});

describe("reading and deleting", () => {
  it("getObjectInfo returns size and type, or null when missing", async () => {
    vi.mocked(S3Client.prototype.send).mockResolvedValueOnce({
      ContentLength: 900,
      ContentType: "image/png",
    } as never);
    expect(await getObjectInfo("a.png")).toEqual({ size: 900, contentType: "image/png" });
    vi.mocked(S3Client.prototype.send).mockRejectedValueOnce(
      Object.assign(new Error("NotFound"), { name: "NotFound" }),
    );
    expect(await getObjectInfo("gone.png")).toBeNull();
  });

  it("deleteWorkspaceFiles lists and deletes everything under workspaces/<id>/", async () => {
    const id = "6f1f7a52-3c41-4c55-9a51-2b1c0b5d2e10";
    vi.mocked(S3Client.prototype.send).mockImplementationOnce(async (command: unknown) => {
      sent.push(command as Sent);
      return { Contents: [{ Key: `workspaces/${id}/a.png` }, { Key: `workspaces/${id}/b.mp4` }] };
    });
    expect(await deleteWorkspaceFiles(id)).toBe(2);
    expect(sent.map((command) => command.constructor.name)).toEqual([
      "ListObjectsV2Command",
      "DeleteObjectsCommand",
    ]);
    expect(sent[0]!.input).toMatchObject({ Prefix: `workspaces/${id}/` });
  });

  it("refuses to delete anything wider than one workspace", async () => {
    for (const bad of ["", "..", "*", "6f1f7a52/../x", "workspaces"]) {
      await expect(deleteWorkspaceFiles(bad)).rejects.toThrow("not a workspace id");
    }
    await expect(deletePrefix("workspaces/abc/")).rejects.toThrow("not a file folder");
    expect(sent).toHaveLength(0);
  });

  it("deleteObject sends a delete for the key", async () => {
    await deleteObject("a.png");
    expect(sent[0]!.constructor.name).toBe("DeleteObjectCommand");
    expect(sent[0]!.input).toEqual({ Bucket: "media", Key: "a.png" });
  });
});
