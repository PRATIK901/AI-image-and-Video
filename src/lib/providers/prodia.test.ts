import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { prodiaProvider, runProdiaJob } = await import("./prodia.ts");

const API = "https://inference.prodia.com/v2";
const TYPE = "inference.flux-fast.schnell.txt2img.v2";
let calls: { url: string; init: RequestInit }[] = [];

/** Fake Prodia: answers by URL. */
function fakeProdia(routes: Record<string, () => Response>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      const route = routes[url];
      return route ? route() : new Response("not found", { status: 404 });
    }),
  );
}

beforeEach(() => {
  calls = [];
  vi.stubEnv("PRODIA_API_KEY", "test-token");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("prodiaProvider", () => {
  it("submits an async job with the price flag and the token", async () => {
    fakeProdia({
      [`${API}/job/async?price=true`]: () =>
        Response.json({ id: "job-1", state: { current: "processing" } }, { status: 201 }),
    });
    expect(await prodiaProvider.submit(TYPE, { prompt: "serum" })).toEqual({ requestId: "job-1" });
    const { init } = calls[0]!;
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ type: TYPE, config: { prompt: "serum" } });
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-token");
  });

  it("maps Prodia's states and reads the error of a failed job", async () => {
    let job: object = { id: "job-1", state: { current: "processing" } };
    fakeProdia({ [`${API}/job/async/job-1/job.json`]: () => Response.json(job) });
    expect((await prodiaProvider.getStatus(TYPE, "job-1")).state).toBe("running");
    job = { id: "job-1", state: { current: "processed" } };
    expect((await prodiaProvider.getStatus(TYPE, "job-1")).state).toBe("succeeded");
    job = { id: "job-1", state: { current: "failed" }, error: "NSFW prompt" };
    expect(await prodiaProvider.getStatus(TYPE, "job-1")).toEqual({
      state: "failed",
      queuePosition: null,
      error: "NSFW prompt",
    });
  });

  it("downloads the output files and reports the price", async () => {
    fakeProdia({
      [`${API}/job/async/job-1/job.json`]: () =>
        Response.json({ id: "job-1", state: { current: "processed" }, price: { dollars: 0.0025 } }),
      [`${API}/job/async/job-1/output`]: () => Response.json(["image.jpg"]),
      [`${API}/job/async/job-1/output/image.jpg`]: () =>
        new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/jpeg" } }),
    });
    const result = await prodiaProvider.getResult(TYPE, "job-1");
    expect(result.costUsd).toBe(0.0025);
    expect(result.files).toEqual([
      {
        kind: "bytes",
        name: "image.jpg",
        bytes: new Uint8Array([1, 2, 3]),
        contentType: "image/jpeg",
      },
    ]);
  });

  it("refuses the result of an unfinished job", async () => {
    fakeProdia({
      [`${API}/job/async/job-1/job.json`]: () =>
        Response.json({ id: "job-1", state: { current: "processing" } }),
    });
    await expect(prodiaProvider.getResult(TYPE, "job-1")).rejects.toThrow(/not finished/);
  });

  it("turns HTTP errors into ProviderErrors (429 = try again later)", async () => {
    fakeProdia({
      [`${API}/job/async?price=true`]: () => new Response("no idle capacity", { status: 429 }),
    });
    await expect(prodiaProvider.submit(TYPE, { prompt: "serum" })).rejects.toMatchObject({
      provider: "prodia",
      status: 429,
      retryable: true,
    });
  });
});

describe("runProdiaJob (synchronous)", () => {
  it("reads the job and the output file from the multipart answer", async () => {
    fakeProdia({
      [`${API}/job?price=true`]: () => {
        const form = new FormData();
        form.append(
          "job",
          new Blob([JSON.stringify({ id: "j", price: { dollars: 0.001 } })]),
          "job.json",
        );
        form.append(
          "output",
          new Blob([new Uint8Array([9, 9])], { type: "image/jpeg" }),
          "output.jpg",
        );
        return new Response(form);
      },
    });
    const result = await runProdiaJob(TYPE, { prompt: "serum" });
    expect(result.costUsd).toBe(0.001);
    expect(result.files).toEqual([
      {
        kind: "bytes",
        name: "output.jpg",
        bytes: new Uint8Array([9, 9]),
        contentType: "image/jpeg",
      },
    ]);
    expect((calls[0]!.init.headers as Record<string, string>).Accept).toBe("multipart/form-data");
  });
});
