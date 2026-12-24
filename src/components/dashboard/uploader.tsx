"use client";

import {
  CheckCircle2Icon,
  ImageUpIcon,
  LoaderCircleIcon,
  RotateCcwIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  checkUploadFile,
  describeTypes,
  formatBytes,
  uploadKinds,
  type UploadedFile,
  type UploadKind,
  type UploadTicket,
} from "@/lib/uploads";
import { cn } from "@/lib/utils";

// Drag-and-drop (or tap to choose) image uploader with progress and preview.
// 1. asks POST /api/uploads for a signed URL, 2. PUTs the file straight to R2 (progress bar),
// 3. calls `onUploaded` — usually a server action that checks the file and saves its key.
//
//   <Uploader workspaceId={workspace.id} kind="logo" onUploaded={saveBrandLogo} />

/** An upload that takes longer than this gets a "slow connection" note. */
const slowAfterMs = 8000;

type Status = "uploading" | "saving" | "done" | "error";
type Item = {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: Status;
  error: string | null;
  /** Still uploading after a while: say so, so nobody closes the page. */
  slow?: boolean;
  /** Set once the file is stored and accepted. */
  uploaded?: UploadedFile;
};

export type UploaderProps = {
  workspaceId: string;
  kind: UploadKind;
  /** Allow several files at once (e.g. product photos). Default: one file. */
  multiple?: boolean;
  /** After the file is stored. Return { error } to show a problem (e.g. from a server action). */
  onUploaded?: (file: UploadedFile) => Promise<{ error?: string } | void> | void;
  /** When the user takes an uploaded file off the list (e.g. to drop it from a form). */
  onRemoved?: (file: UploadedFile) => void;
  /** Image shown before anything new is uploaded, e.g. the current logo. */
  currentUrl?: string | null;
  title?: string;
  className?: string;
};

async function requestTicket(
  workspaceId: string,
  kind: UploadKind,
  file: File,
): Promise<UploadTicket> {
  const response = await fetch("/api/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workspaceId, kind, contentType: file.type, size: file.size }),
  });
  const body = (await response.json().catch(() => ({}))) as Partial<UploadTicket> & {
    error?: string;
  };
  if (!response.ok) throw new Error(body.error ?? "Upload failed. Please try again.");
  return body as UploadTicket;
}

/** PUTs the file to R2. XMLHttpRequest because fetch() can't report upload progress. */
function putFile(ticket: UploadTicket, file: File, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", ticket.uploadUrl);
    for (const [name, value] of Object.entries(ticket.headers)) {
      request.setRequestHeader(name, value);
    }
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new Error(`Upload was refused (error ${request.status}). Please try again.`));
    request.onerror = () =>
      reject(new Error("Couldn't upload the file. Check your connection and try again."));
    request.send(file);
  });
}

/**
 * Uploads a file without the drop zone (e.g. a PNG the creative editor drew): signed URL, then
 * PUT. Returns what `onUploaded` actions expect.
 */
export async function uploadToR2(
  workspaceId: string,
  kind: UploadKind,
  file: File,
  onProgress: (percent: number) => void = () => {},
): Promise<UploadedFile> {
  const ticket = await requestTicket(workspaceId, kind, file);
  await putFile(ticket, file, onProgress);
  return { kind, key: ticket.key, publicUrl: ticket.publicUrl };
}

export function Uploader({
  workspaceId,
  kind,
  multiple = false,
  onUploaded,
  onRemoved,
  currentUrl,
  title,
  className,
}: UploaderProps) {
  const rules = uploadKinds[kind];
  const inputId = useId();
  const hintId = useId();
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  // Free the preview images' memory when the uploader goes away.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(
    () => () => itemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl)),
    [],
  );

  const update = (id: string, change: Partial<Item>) =>
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...change } : item)));

  async function upload(item: Item) {
    update(item.id, { status: "uploading", progress: 0, error: null, slow: false });
    const slowTimer = window.setTimeout(() => update(item.id, { slow: true }), slowAfterMs);
    try {
      const ticket = await requestTicket(workspaceId, kind, item.file);
      await putFile(ticket, item.file, (progress) => update(item.id, { progress }));
      update(item.id, { status: "saving", progress: 100 });
      const uploaded = { kind, key: ticket.key, publicUrl: ticket.publicUrl };
      const result = await onUploaded?.(uploaded);
      if (result && result.error) throw new Error(result.error);
      update(item.id, { status: "done", uploaded });
      setAnnouncement(`${item.file.name} uploaded.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed.";
      update(item.id, { status: "error", error: message });
      setAnnouncement(`${item.file.name}: ${message}`);
    } finally {
      window.clearTimeout(slowTimer);
    }
  }

  function addFiles(list: FileList | null) {
    const files = Array.from(list ?? []).slice(0, multiple ? undefined : 1);
    if (files.length === 0) return;
    const added = files.map((file): Item => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      progress: 0,
      status: "uploading",
      error: checkUploadFile(kind, file),
    }));
    setItems((current) => {
      if (multiple) return [...current, ...added];
      current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return added;
    });
    for (const item of added) {
      if (item.error) {
        update(item.id, { status: "error" });
        setAnnouncement(`${item.file.name}: ${item.error}`);
      } else {
        void upload(item);
      }
    }
  }

  function remove(id: string) {
    const gone = items.find((item) => item.id === id);
    if (!gone) return;
    URL.revokeObjectURL(gone.previewUrl);
    setItems((current) => current.filter((item) => item.id !== id));
    if (gone.uploaded) onRemoved?.(gone.uploaded);
  }

  const busy = items.some((item) => item.status === "uploading" || item.status === "saving");
  const showCurrent = !multiple && items.length === 0 && currentUrl;

  return (
    <div className={cn("space-y-3", className)}>
      <label
        htmlFor={inputId}
        aria-describedby={hintId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!busy || multiple) addFiles(event.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-8 text-center transition-colors motion-reduce:transition-none",
          "hover:border-brand-violet/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
          dragging && "border-brand-cyan bg-brand-cyan/5",
          busy && !multiple && "pointer-events-none opacity-60",
        )}
      >
        <span className="grid size-11 place-items-center rounded-xl glass">
          <ImageUpIcon aria-hidden className="size-5 text-brand-cyan" />
        </span>
        <span className="font-medium">
          {title ??
            `Upload ${multiple ? `${rules.label.toLowerCase()}s` : rules.label.toLowerCase()}`}
        </span>
        <span id={hintId} className="text-sm text-muted-foreground">
          Drag {multiple ? "files" : "a file"} here or tap to choose · {describeTypes(kind)}, up to{" "}
          {formatBytes(rules.maxBytes)}
        </span>
        <input
          id={inputId}
          type="file"
          className="sr-only"
          accept={rules.contentTypes.join(",")}
          multiple={multiple}
          disabled={busy && !multiple}
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = ""; // so choosing the same file again still works
          }}
        />
      </label>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {showCurrent && (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
          {/* The file in R2, resized by next/image. */}
          <Image
            src={currentUrl}
            alt={`Current ${rules.label.toLowerCase()}`}
            width={56}
            height={56}
            className="size-14 rounded-lg bg-white/5 object-contain"
          />
          <span className="text-sm text-muted-foreground">Current {rules.label.toLowerCase()}</span>
        </div>
      )}

      {items.length > 0 && (
        <ul className={cn("grid gap-2", multiple && "sm:grid-cols-2")}>
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3"
            >
              {/* Local preview (blob: URL) of the chosen file: nothing to resize on a server. */}
              <Image
                src={item.previewUrl}
                alt=""
                width={56}
                height={56}
                unoptimized
                className="size-14 shrink-0 rounded-lg bg-white/5 object-contain"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate text-sm font-medium">{item.file.name}</p>
                {item.status === "uploading" && (
                  <Progress value={item.progress} aria-label={`Uploading ${item.file.name}`} />
                )}
                <p
                  className={cn(
                    "flex items-center gap-1.5 text-xs",
                    item.status === "error" ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  {item.status === "uploading" &&
                    `${formatBytes((item.file.size * item.progress) / 100)} of ${formatBytes(item.file.size)}${item.slow ? " · Slow connection, keep this page open" : ""}`}
                  {item.status === "saving" && (
                    <>
                      <LoaderCircleIcon
                        aria-hidden
                        className="size-3.5 animate-spin motion-reduce:animate-none"
                      />
                      Saving…
                    </>
                  )}
                  {item.status === "done" && (
                    <>
                      <CheckCircle2Icon aria-hidden className="size-3.5 text-brand-cyan" />
                      Uploaded
                    </>
                  )}
                  {item.status === "error" && (
                    <>
                      <TriangleAlertIcon aria-hidden className="size-3.5 shrink-0" />
                      <span className="line-clamp-2">{item.error}</span>
                    </>
                  )}
                </p>
              </div>
              {item.status === "error" && !checkUploadFile(kind, item.file) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Try ${item.file.name} again`}
                  onClick={() => void upload(item)}
                >
                  <RotateCcwIcon aria-hidden />
                </Button>
              )}
              {(item.status === "error" || item.status === "done") && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${item.file.name} from the list`}
                  onClick={() => remove(item.id)}
                >
                  <XIcon aria-hidden />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
