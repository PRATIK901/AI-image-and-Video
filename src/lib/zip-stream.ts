import { Zip, ZipPassThrough } from "fflate";

// A ZIP file built while it downloads: each file is read (e.g. from R2) only when the browser
// asks for more, so a pack of many videos never sits in memory. Files are stored, not
// compressed (MP4s don't get smaller). No ZIP64: keep a pack under 4 GB.

export type ZipSource = {
  name: string;
  /** The file's bytes, opened when its turn comes. */
  open: () => Promise<ReadableStream<Uint8Array> | Uint8Array>;
};

export function zipStream(sources: ZipSource[]): ReadableStream<Uint8Array> {
  const ready: Uint8Array[] = [];
  let failure: Error | null = null;
  const zip = new Zip((error, chunk) => {
    if (error) failure = error;
    else ready.push(chunk);
  });

  function* drain() {
    if (failure) throw failure;
    while (ready.length > 0) yield ready.shift()!;
  }

  async function* chunks() {
    for (const source of sources) {
      const entry = new ZipPassThrough(source.name);
      zip.add(entry);
      const data = await source.open();
      if (data instanceof Uint8Array) {
        entry.push(data, true);
      } else {
        const reader = data.getReader();
        try {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            entry.push(value);
            yield* drain();
          }
        } finally {
          reader.releaseLock();
        }
        entry.push(new Uint8Array(0), true);
      }
      yield* drain();
    }
    zip.end();
    yield* drain();
  }

  const iterator = chunks();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await iterator.next();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    async cancel() {
      await iterator.return(undefined);
    },
  });
}
