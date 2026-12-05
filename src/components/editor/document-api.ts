// Typed client calls for a single document and its shares (contract: docs/engineering/API_CONTRACTS.md).
import type { JSONContent } from "@tiptap/core";
import { apiFetch } from "@/lib/api-client";
import type {
  DocFull,
  DocSummary,
  DocVersion,
  ShareEntry,
  ShareList,
  ShareRole,
} from "@/modules/documents/types";

// Browsers reject keepalive requests with bodies over 64 KiB; stay under it with headroom.
const KEEPALIVE_MAX_BYTES = 60_000;

const docPath = (id: string) => `/api/documents/${encodeURIComponent(id)}`;

export function getDocument(id: string) {
  return apiFetch<DocFull>(docPath(id));
}

/**
 * `baseUpdatedAt` = the updatedAt this client last saw (E-2). The server answers 409 CONFLICT with
 * `details.current` (see ConflictDetails) instead of writing when the document changed since then.
 */
export function updateDocument(
  id: string,
  patch: { title?: string; content?: JSONContent; baseUpdatedAt?: string },
) {
  const body = JSON.stringify(patch);
  // keepalive lets the last autosave survive a tab close / navigation away.
  const keepalive = new Blob([body]).size < KEEPALIVE_MAX_BYTES;
  return apiFetch<DocSummary>(docPath(id), { method: "PATCH", body, keepalive });
}

export function getShares(id: string) {
  return apiFetch<ShareList>(`${docPath(id)}/shares`);
}

export function upsertShare(id: string, email: string, role: ShareRole) {
  return apiFetch<ShareEntry>(`${docPath(id)}/shares`, {
    method: "PUT",
    body: JSON.stringify({ email, role }),
  });
}

export function removeShare(id: string, userId: string) {
  return apiFetch<void>(`${docPath(id)}/shares/${encodeURIComponent(userId)}`, { method: "DELETE" });
}

/** Newest first. The API wraps the list (`{ versions }`); callers get the bare array. */
export async function getVersions(id: string) {
  const { versions } = await apiFetch<{ versions: DocVersion[] }>(`${docPath(id)}/versions`);
  return versions;
}

/** Snapshots what is STORED on the server — flush pending autosaves before calling it. */
export function createVersion(id: string) {
  return apiFetch<DocVersion>(`${docPath(id)}/versions`, { method: "POST" });
}

/** The server snapshots the current state before restoring, so a restore is itself undoable. */
export function restoreVersion(id: string, versionId: string) {
  return apiFetch<DocFull>(`${docPath(id)}/versions/${encodeURIComponent(versionId)}/restore`, {
    method: "POST",
  });
}
