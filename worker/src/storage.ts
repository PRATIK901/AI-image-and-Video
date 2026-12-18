import { createWriteStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import type { WorkerEnv } from "./env";

// Cloudflare R2 (S3-compatible): the worker reads the task's files by key and writes the
// finished ad. Same bucket and settings as the app (src/lib/r2.ts).

export type Storage = ReturnType<typeof createStorage>;

export function createStorage(env: WorkerEnv) {
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
  });

  return {
    /** Saves `key` to `file`. Returns its size, or null if the file doesn't exist in R2. */
    async download(key: string, file: string, signal?: AbortSignal): Promise<number | null> {
      try {
        const object = await client.send(
          new GetObjectCommand({ Bucket: env.R2_BUCKET, Key: key }),
          {
            abortSignal: signal,
          },
        );
        if (!object.Body) throw new Error(`R2 returned no data for ${key}.`);
        await pipeline(object.Body as Readable, createWriteStream(file), { signal });
        return object.ContentLength ?? 0;
      } catch (error) {
        if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404)
          return null;
        throw error;
      }
    },

    /** Uploads a finished file, labelled as AI-generated (rule 5). */
    async upload(key: string, file: string, contentType: string) {
      const body = await readFile(file);
      await client.send(
        new PutObjectCommand({
          Bucket: env.R2_BUCKET,
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: "public, max-age=31536000, immutable",
          Metadata: { "ai-generated": "true" },
        }),
      );
      return body.length;
    },

    /** Deletes files (e.g. the previous render of an ad). */
    async remove(keys: string[]) {
      if (keys.length === 0) return;
      await client.send(
        new DeleteObjectsCommand({
          Bucket: env.R2_BUCKET,
          Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
        }),
      );
    },
  };
}
