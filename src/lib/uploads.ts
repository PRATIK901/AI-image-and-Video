import { z } from "zod";

// What users may upload from the browser, and where it goes in the R2 bucket.
// Used by the <Uploader> (quick check before uploading), the upload API route
// (src/app/api/uploads/route.ts) and server actions that save an upload (final check).
//
// Bucket layout:
//   workspaces/{workspaceId}/products/…            product photos (browser uploads)
//   workspaces/{workspaceId}/logos/…               brand logos (browser uploads)
//   workspaces/{workspaceId}/creatives/…           ad creatives from the image editor (browser)
//   workspaces/{workspaceId}/feedback/…            screenshots sent with in-app feedback (browser)
//   workspaces/{workspaceId}/renders/{variantId}/… finished ads (render worker)
//   workspaces/{workspaceId}/jobs/{jobId}/…        AI outputs copied from providers (server)
//   presenters/…                                   AI presenter faces and previews (admin)
//   voices/samples/…                               voice preview clips (admin)

const MB = 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const uploadKinds = {
  productPhoto: {
    label: "Product photo",
    folder: "products",
    contentTypes: IMAGE_TYPES,
    maxBytes: 10 * MB,
  },
  // No SVG: it can carry scripts, and the video renderer needs a plain image.
  logo: { label: "Logo", folder: "logos", contentTypes: IMAGE_TYPES, maxBytes: 2 * MB },
  // PNG exported by the creative editor (/app/images/<id>), with its AI-generated note inside
  creative: {
    label: "Ad creative",
    folder: "creatives",
    contentTypes: ["image/png"],
    maxBytes: 15 * MB,
  },
  // the optional picture of the in-app feedback form (seen only by us, in /admin/feedback)
  feedbackScreenshot: {
    label: "Screenshot",
    folder: "feedback",
    contentTypes: IMAGE_TYPES,
    maxBytes: 5 * MB,
  },
} as const;

export type UploadKind = keyof typeof uploadKinds;

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** "10 MB", "2 MB" — for messages. */
export const formatBytes = (bytes: number) =>
  bytes >= MB ? `${Math.round((bytes / MB) * 10) / 10} MB` : `${Math.ceil(bytes / 1024)} KB`;

/** "JPG, PNG or WebP" — for messages. */
export function describeTypes(kind: UploadKind) {
  const names = uploadKinds[kind].contentTypes.map((type) =>
    type === "image/webp" ? "WebP" : extensions[type]!.toUpperCase(),
  );
  return `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
}

/** Why a file can't be uploaded as `kind`, or null if it's fine. */
export function checkUploadFile(kind: UploadKind, file: { type: string; size: number }) {
  const rules = uploadKinds[kind];
  if (!(rules.contentTypes as readonly string[]).includes(file.type)) {
    return `${rules.label} must be a ${describeTypes(kind)} image.`;
  }
  if (file.size <= 0) return "This file is empty.";
  if (file.size > rules.maxBytes) {
    return `${rules.label} must be ${formatBytes(rules.maxBytes)} or smaller (this one is ${formatBytes(file.size)}).`;
  }
  return null;
}

/**
 * The real type of image bytes (from their first bytes, not from what a server claims):
 * "image/jpeg", "image/png", "image/webp", or null for anything else (SVG, GIF, AVIF, HTML…).
 */
export function sniffImageType(bytes: Uint8Array): (typeof IMAGE_TYPES)[number] | null {
  const starts = (offset: number, ...values: number[]) =>
    values.every((value, index) => bytes[offset + index] === value);
  if (starts(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (starts(0, 0x52, 0x49, 0x46, 0x46) && starts(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}

/** Body of POST /api/uploads. */
export const uploadRequestSchema = z
  .object({
    workspaceId: z.uuid(),
    kind: z.enum(Object.keys(uploadKinds) as [UploadKind, ...UploadKind[]]),
    contentType: z.string().max(100),
    size: z.int().positive(),
  })
  .superRefine((value, ctx) => {
    const problem = checkUploadFile(value.kind, { type: value.contentType, size: value.size });
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  });

export type UploadRequest = z.infer<typeof uploadRequestSchema>;

/** What the upload API answers: where to PUT the file, and where it will live. */
export type UploadTicket = {
  key: string;
  uploadUrl: string;
  /** Send exactly these headers with the PUT (they are part of the signature). */
  headers: Record<string, string>;
  publicUrl: string;
  expiresAt: string;
};

/** What the <Uploader> hands to `onUploaded` after a file is in R2. */
export type UploadedFile = { kind: UploadKind; key: string; publicUrl: string };

const folderOf = (workspaceId: string, kind: UploadKind) =>
  `workspaces/${workspaceId}/${uploadKinds[kind].folder}/`;

/**
 * A new, unguessable key for a browser upload, e.g.
 * workspaces/<id>/logos/2f1c…e9.png. The user's file name is never used (no odd characters,
 * no overwriting someone else's file).
 */
export function newUploadKey(workspaceId: string, kind: UploadKind, contentType: string) {
  const extension = extensions[contentType] ?? "bin";
  return `${folderOf(workspaceId, kind)}${crypto.randomUUID()}.${extension}`;
}

/** True if `key` is a `kind` upload of this workspace (check before saving a key from the browser). */
export function isUploadKeyOf(key: string, workspaceId: string, kind: UploadKind) {
  const prefix = folderOf(workspaceId, kind);
  return key.startsWith(prefix) && /^[0-9a-f-]{36}\.[a-z]+$/.test(key.slice(prefix.length));
}

/** Keys of files the server writes (not browser uploads). */
export const storageKeys = {
  render: (workspaceId: string, variantId: string, fileName: string) =>
    `workspaces/${workspaceId}/renders/${variantId}/${fileName}`,
  jobOutput: (workspaceId: string, jobId: string, fileName: string) =>
    `workspaces/${workspaceId}/jobs/${jobId}/${fileName}`,
  presenter: (fileName: string) => `presenters/${fileName}`,
  voiceSample: (fileName: string) => `voices/samples/${fileName}`,
  /** Background music the render worker mixes in: one track per mood, uploaded by us. */
  music: (mood: string) => `music/${mood}.mp3`,
};
