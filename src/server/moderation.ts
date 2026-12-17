import "server-only";

// Content check before any AI job runs (CLAUDE.md: the Generate API checks moderation first).
// STUB for now: allows everything. A later prompt plugs in a real check here (e.g. a text
// moderation model for prompts and scripts, a face/consent check for uploaded images).

export type ModerationResult = { allowed: true } | { allowed: false; reason: string };

export type ModerationRequest = {
  workspaceId: string;
  kind: string;
  input: Record<string, unknown>;
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- stub: the real check reads it
export async function checkModeration(request: ModerationRequest): Promise<ModerationResult> {
  return { allowed: true };
}
