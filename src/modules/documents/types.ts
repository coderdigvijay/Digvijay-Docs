// Mirrors docs/engineering/API_CONTRACTS.md (Digvijay Docs). Shared by API routes and the client.
import type { JSONContent } from "@tiptap/core";

export type Role = "OWNER" | "EDITOR" | "VIEWER";
export type ShareRole = Exclude<Role, "OWNER">;
export type UserRef = { id: string; name: string; email: string };

export type DocSummary = { id: string; title: string; updatedAt: string; owner: UserRef; role: Role };
export type DocFull = DocSummary & { content: JSONContent };

/** Dashboard row: summary plus a short plain-text preview of the content (E-3). */
export type DocListItem = DocSummary & { preview: string };
export type DocumentList = { owned: DocListItem[]; shared: DocListItem[] };
export const PREVIEW_MAX_CHARS = 140;

/**
 * Optimistic concurrency (E-2): PATCH may send `baseUpdatedAt` = the `updatedAt` the client last saw.
 * If the document has changed since, the API answers 409 CONFLICT with
 * `details: { current: DocSummary }` and does NOT write. Omitting it keeps last-write-wins.
 */
export type ConflictDetails = { current: DocSummary };

/**
 * Public links (E-5). A document is public when it has a `publicToken` (random, 128-bit,
 * base64url) — NOT its id, because cuids are not secret. Anyone with `/p/<token>` can READ it
 * without logging in; editing still requires an EDITOR/OWNER share. Turning public off deletes the
 * token (old links die); turning it on again issues a new one. Public docs never appear in other
 * users' dashboards.
 *   PUT  /api/documents/:id/visibility  { isPublic: boolean }  owner only → 200 Visibility
 *   GET  /api/documents/:id/shares      → ShareList now also carries `visibility` (owner sees token)
 *   GET  /api/public/:token             no auth → 200 PublicDoc | 404 (unknown/revoked token)
 */
export type Visibility = { isPublic: boolean; publicToken: string | null };
export type PublicDoc = { title: string; content: JSONContent; updatedAt: string; ownerName: string };
export const publicPath = (token: string) => `/p/${token}`;

/** Presence (E-4): users seen on a document within PRESENCE_WINDOW_MS, excluding the caller. */
export type PresenceUser = { id: string; name: string };
export type PresenceResponse = { active: PresenceUser[] };
export const PRESENCE_HEARTBEAT_MS = 10_000;
export const PRESENCE_WINDOW_MS = 30_000;
export type ShareEntry = { user: UserRef; role: ShareRole };
/** `visibility.publicToken` is only included for the owner (null for others). */
export type ShareList = { owner: UserRef; shares: ShareEntry[]; visibility?: Visibility };

export type ApiErrorBody = { error: { code: string; message: string; details?: unknown } };

export const IMPORT_ACCEPT = [".txt", ".md", ".docx"] as const;
export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;
export const CONTENT_MAX_BYTES = 1024 * 1024;
/** Zip-bomb guard for .docx: total inflated size of all zip entries (SEC-2). */
export const IMPORT_MAX_UNCOMPRESSED_BYTES = 20 * 1024 * 1024;
/** Converted HTML larger than this could never fit in CONTENT_MAX_BYTES anyway; stop before parsing it. */
export const IMPORT_MAX_HTML_CHARS = 5 * 1024 * 1024;

/** Version list entry; `content` is deliberately omitted to keep the list cheap (F-8). */
export type DocVersion = { id: string; title: string; createdAt: string; createdBy: UserRef };
/** One version with its content, for the read-only "open version" view (E-7). */
export type DocVersionFull = DocVersion & { content: JSONContent; documentId: string; role: Role };

// Shared display/validation constants (single source for client and server).
export const DEFAULT_TITLE = "Untitled document";
export const TITLE_MAX_LENGTH = 200;
export const ROLE_LABEL: Record<Role, string> = { OWNER: "Owner", EDITOR: "Editor", VIEWER: "Viewer" };
export const formatMb = (bytes: number) => `${Math.round(bytes / (1024 * 1024))} MB`;
export const IMPORT_TYPES_LABEL = IMPORT_ACCEPT.join(", ");
