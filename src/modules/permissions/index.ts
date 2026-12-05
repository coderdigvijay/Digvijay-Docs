// Pure access rules for documents (docs/engineering/AUTHENTICATION_AUTHORIZATION.md access matrix).
// No I/O here so the whole matrix is unit-testable; services load data and pass it in.
import type { Role, ShareRole } from "@/modules/documents/types";

export type DocOwnership = { ownerId: string };
export type ShareGrant = { userId: string; role: ShareRole };

/** The user's effective role on a document, or null when they have no access at all. */
export function roleFor(userId: string, doc: DocOwnership, shares: readonly ShareGrant[]): Role | null {
  // Ownership wins over any (stale) share row for the owner.
  if (doc.ownerId === userId) return "OWNER";
  return shares.find((s) => s.userId === userId)?.role ?? null;
}

export function canRead(role: Role | null): boolean {
  return role !== null;
}

export function canEdit(role: Role | null): boolean {
  return role === "OWNER" || role === "EDITOR";
}

/** Sharing and deletion are owner-only. */
export function isOwner(role: Role | null): boolean {
  return role === "OWNER";
}
