import "server-only";

import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  NotFound,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
// relative import with .ts: scripts/generate-presenters.ts runs this file in plain Node
import { serverEnv } from "./env.ts";
import { fakeServicesUrl, throughFakeServices } from "./fake-services.ts";
import { mediaUrl } from "./media-url.ts";

// Cloudflare R2 file storage, through the AWS S3 SDK (R2 speaks the S3 API).
// Checked 2026-12-17 on developers.cloudflare.com/r2: region "auto", endpoint
// https://<account id>.r2.cloudflarestorage.com; presigned URLs work for GET / HEAD / PUT /
// DELETE (not POST forms), and a signed Content-Type must match the upload.
// Folder layout and upload limits: src/lib/uploads.ts. Setup steps: DOCUMENTATION.md.

export type StoredFile = {
  /** Path inside the bucket, e.g. "workspaces/<id>/logos/<uuid>.png". */
  key: string;
  /** Public address of the file (R2_PUBLIC_URL + key). */
  url: string;
};

type WriteOptions = {
  contentType: string;
  /** CLAUDE.md rule 5: every AI output is labelled in its metadata ("ai-generated: true"). */
  aiGenerated: boolean;
  cacheControl?: string;
};

let client: S3Client | null = null;
/** Made on first use, so the site runs before the R2 keys are filled in. */
function r2() {
  const fake = fakeServicesUrl();
  client ??= new S3Client({
    region: "auto",
    // end-to-end tests: the fake storage (src/lib/fake-services.ts), bucket in the path
    endpoint: fake ? `${fake}/r2` : `https://${serverEnv.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    forcePathStyle: Boolean(fake),
    credentials: {
      accessKeyId: serverEnv.R2_ACCESS_KEY_ID,
      secretAccessKey: serverEnv.R2_SECRET_ACCESS_KEY,
    },
    // Newer SDKs add checksum fields to every request and signed URL by default. Only send
    // them when an operation needs them, so browser uploads to signed URLs keep working.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return client;
}

const objectSettings = (key: string, options: WriteOptions) => ({
  Bucket: serverEnv.R2_BUCKET,
  Key: key,
  ContentType: options.contentType,
  CacheControl: options.cacheControl ?? "public, max-age=31536000, immutable",
  Metadata: options.aiGenerated ? { "ai-generated": "true" } : undefined,
});

/** The public address of a file in the bucket. */
export function getPublicUrl(key: string) {
  return mediaUrl(serverEnv.R2_PUBLIC_URL, key);
}

/** The bucket's public address for the browser (mediaUrl()), or null when R2 isn't set up. */
export function mediaBaseOrNull() {
  try {
    return serverEnv.R2_PUBLIC_URL;
  } catch {
    return null;
  }
}

/** getPublicUrl(key), or null when there is no key or R2 isn't set up yet (pages still work). */
export function publicUrlOrNull(key: string | null | undefined) {
  if (!key) return null;
  try {
    return getPublicUrl(key);
  } catch {
    return null;
  }
}

/** Saves bytes we already have (e.g. a Prodia image, a rendered thumbnail) in R2. */
export async function uploadBuffer(
  key: string,
  body: Uint8Array,
  options: WriteOptions,
): Promise<StoredFile> {
  await r2().send(new PutObjectCommand({ ...objectSettings(key, options), Body: body }));
  return { key, url: getPublicUrl(key) };
}

/**
 * Copies a file from a (temporary) provider URL into R2 without holding it all in memory:
 * the download is streamed and uploaded in 5 MB parts. Stops if it grows past `maxBytes`.
 */
export async function uploadFromUrl(
  sourceUrl: string,
  key: string,
  options: Omit<WriteOptions, "contentType"> & { contentType?: string; maxBytes?: number },
): Promise<StoredFile & { size: number }> {
  if (!sourceUrl.startsWith("https://"))
    throw new Error("uploadFromUrl only copies https:// links.");
  const response = await fetch(throughFakeServices(sourceUrl));
  if (!response.ok || !response.body) {
    throw new Error(`Couldn't download ${sourceUrl}: HTTP ${response.status}`);
  }
  const maxBytes = options.maxBytes ?? 500 * 1024 * 1024;
  const declared = Number(response.headers.get("content-length"));
  if (declared > maxBytes) throw new Error(`File is too big (${declared} bytes).`);

  let size = 0;
  const counted = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        size += chunk.byteLength;
        if (size > maxBytes)
          controller.error(new Error(`File is too big (over ${maxBytes} bytes).`));
        else controller.enqueue(chunk);
      },
    }),
  );
  const contentType =
    options.contentType ?? response.headers.get("content-type") ?? "application/octet-stream";
  await new Upload({
    client: r2(),
    params: { ...objectSettings(key, { ...options, contentType }), Body: counted },
  }).done();
  return { key, url: getPublicUrl(key), size };
}

/**
 * A short-lived address the BROWSER can PUT one file to, straight into R2 (the file never
 * passes through our server). Type and size are part of the signature, so the browser must
 * send exactly that Content-Type and file size. Check the upload afterwards with
 * getObjectInfo() before saving its key.
 */
export async function getSignedUploadUrl(input: {
  key: string;
  contentType: string;
  size: number;
  expiresInSeconds?: number;
}) {
  const expiresIn = input.expiresInSeconds ?? 300;
  const url = await getSignedUrl(
    r2(),
    new PutObjectCommand({
      Bucket: serverEnv.R2_BUCKET,
      Key: input.key,
      ContentType: input.contentType,
      ContentLength: input.size,
    }),
    { expiresIn, signableHeaders: new Set(["content-type", "content-length"]) },
  );
  return {
    url,
    headers: { "Content-Type": input.contentType },
    expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
  };
}

/** Size and type of a stored file, or null if there is no such file. */
export async function getObjectInfo(key: string) {
  try {
    const head = await r2().send(new HeadObjectCommand({ Bucket: serverEnv.R2_BUCKET, Key: key }));
    return { size: head.ContentLength ?? 0, contentType: head.ContentType ?? null };
  } catch (error) {
    if (error instanceof NotFound || (error as { name?: string }).name === "NotFound") return null;
    throw error;
  }
}

/** A stored file as a stream, with its size (downloads, the A/B pack). Throws if it's missing. */
export async function getObject(key: string) {
  const object = await r2().send(new GetObjectCommand({ Bucket: serverEnv.R2_BUCKET, Key: key }));
  if (!object.Body) throw new Error(`File ${key} is empty.`);
  return {
    stream: object.Body.transformToWebStream() as ReadableStream<Uint8Array>,
    size: object.ContentLength ?? null,
  };
}

/** A stored file's bytes as a stream. Throws if it's missing. */
export async function getObjectStream(key: string) {
  return (await getObject(key)).stream;
}

/**
 * Deletes every file whose key starts with `prefix` (e.g. "workspaces/<id>/renders/<ad>/").
 * Returns how many were deleted. The prefix must end with "/" so it never matches a
 * neighbouring folder.
 */
export async function deletePrefix(prefix: string) {
  if (!prefix.endsWith("/") || prefix.split("/").length < 4) {
    throw new Error(`Refusing to delete "${prefix}": not a file folder.`);
  }
  return deleteAllUnder(prefix);
}

/**
 * Deletes every file of one workspace (workspaces/<id>/…): only for account deletion
 * (src/server/account-deletion.ts). Refuses anything that isn't a workspace id.
 */
export async function deleteWorkspaceFiles(workspaceId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(workspaceId)) {
    throw new Error(`Refusing to delete the files of "${workspaceId}": not a workspace id.`);
  }
  return deleteAllUnder(`workspaces/${workspaceId}/`);
}

async function deleteAllUnder(prefix: string) {
  let deleted = 0;
  let token: string | undefined;
  do {
    const page = await r2().send(
      new ListObjectsV2Command({
        Bucket: serverEnv.R2_BUCKET,
        Prefix: prefix,
        ContinuationToken: token,
      }),
    );
    const keys = (page.Contents ?? []).flatMap((item) => (item.Key ? [{ Key: item.Key }] : []));
    if (keys.length > 0) {
      await r2().send(
        new DeleteObjectsCommand({
          Bucket: serverEnv.R2_BUCKET,
          Delete: { Objects: keys, Quiet: true },
        }),
      );
      deleted += keys.length;
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
  return deleted;
}

/** Deletes a file (no error if it's already gone). */
export async function deleteObject(key: string) {
  await r2().send(new DeleteObjectCommand({ Bucket: serverEnv.R2_BUCKET, Key: key }));
}
