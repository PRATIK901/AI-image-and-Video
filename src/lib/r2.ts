import "server-only";

// Cloudflare R2 storage (S3-compatible). Every generated file is copied here,
// because provider URLs (fal, Prodia) expire.
// Env: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL (serverEnv).
//
// TODO (storage prompt): run `npm install @aws-sdk/client-s3`, create an S3Client with
//   endpoint https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com and region "auto",
// then implement the functions below.

export type StoredFile = {
  /** Path inside the bucket, e.g. "ads/<adId>/final.mp4". */
  key: string;
  /** Public URL to show/download the file. */
  url: string;
};

/** Downloads a file from a (temporary) provider URL and saves it in R2. */
export const copyUrlToR2: (sourceUrl: string, key: string) => Promise<StoredFile> = async () => {
  throw new Error("Not set up yet: src/lib/r2.ts copyUrlToR2 (see the TODO in that file).");
};

/** Builds the public URL for a file already stored in R2. */
export const getPublicUrl: (key: string) => string = () => {
  throw new Error("Not set up yet: src/lib/r2.ts getPublicUrl (see the TODO in that file).");
};
