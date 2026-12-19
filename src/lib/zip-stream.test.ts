import { strFromU8, strToU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { zipStream } from "./zip-stream";

const streamOf = (...parts: string[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      parts.forEach((part) => controller.enqueue(strToU8(part)));
      controller.close();
    },
  });

async function readAll(stream: ReadableStream<Uint8Array>) {
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

describe("zipStream", () => {
  it("makes a ZIP of streamed and in-memory files, opening each in turn", async () => {
    const opened: string[] = [];
    const zip = await readAll(
      zipStream([
        {
          name: "a_hook1_9x16.mp4",
          open: async () => (opened.push("a"), streamOf("first ", "video ", "bytes")),
        },
        { name: "b.csv", open: async () => (opened.push("b"), strToU8("File name\r\nx\r\n")) },
      ]),
    );
    expect(opened).toEqual(["a", "b"]);
    const files = unzipSync(zip);
    expect(Object.keys(files)).toEqual(["a_hook1_9x16.mp4", "b.csv"]);
    expect(strFromU8(files["a_hook1_9x16.mp4"]!)).toBe("first video bytes");
    expect(strFromU8(files["b.csv"]!)).toBe("File name\r\nx\r\n");
  });

  it("only reads the next file when the download asks for more", async () => {
    const opened: string[] = [];
    const reader = zipStream([
      { name: "1.mp4", open: async () => (opened.push("1"), streamOf("one")) },
      { name: "2.mp4", open: async () => (opened.push("2"), streamOf("two")) },
    ]).getReader();
    await reader.read();
    expect(opened).toEqual(["1"]);
    await reader.cancel();
  });

  it("fails the download when a file can't be read", async () => {
    const stream = zipStream([
      {
        name: "gone.mp4",
        open: async () => {
          throw new Error("NoSuchKey");
        },
      },
    ]);
    await expect(readAll(stream)).rejects.toThrow("NoSuchKey");
  });
});
