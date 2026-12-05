import "server-only";
import type { JSONContent } from "@tiptap/core";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { canEdit, canRead, isOwner, roleFor } from "@/modules/permissions";
import { extractPreview } from "./preview";
import { assertContentSize, type PatchDocumentInput, type ShareInput } from "./schemas";
import { type ConflictDetails, DEFAULT_TITLE, type DocFull, type DocListItem, type DocSummary, type DocumentList, type Role, type ShareEntry, type ShareList, type UserRef } from "./types";

const userRef = { id: true, name: true, email: true } as const;
const summaryFields = { id: true, title: true, updatedAt: true, owner: { select: userRef } } as const;

export const EMPTY_DOC: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

type SummaryRow = { id: string; title: string; updatedAt: Date; owner: UserRef };

function toSummary(row: SummaryRow, role: Role): DocSummary {
  return { id: row.id, title: row.title, updatedAt: row.updatedAt.toISOString(), owner: row.owner, role };
}

function toFull(row: SummaryRow & { content: Prisma.JsonValue }, role: Role): DocFull {
  return { ...toSummary(row, role), content: row.content as JSONContent };
}

/**
 * Loads a document and the caller's role. No read access is reported as 404 so that
 * strangers cannot probe which document ids exist.
 */
export async function loadForUser(userId: string, documentId: string) {
  const doc = await db.document.findUnique({
    where: { id: documentId },
    select: { ...summaryFields, ownerId: true, content: true, shares: { select: { userId: true, role: true } } },
  });
  const role = doc ? roleFor(userId, doc, doc.shares) : null;
  if (!doc || !canRead(role) || !role) throw new ApiError("NOT_FOUND", "Document not found");
  return { doc, role };
}

// Selects full content to build previews; fine at this scale (a stored preview column would scale better).
const listFields = { ...summaryFields, content: true } as const;

function toListItem(row: SummaryRow & { content: Prisma.JsonValue }, role: Role): DocListItem {
  return { ...toSummary(row, role), preview: extractPreview(row.content) };
}

export async function listDocuments(userId: string): Promise<DocumentList> {
  const [owned, shared] = await Promise.all([
    db.document.findMany({ where: { ownerId: userId }, orderBy: { updatedAt: "desc" }, select: listFields }),
    db.documentShare.findMany({
      where: { userId },
      orderBy: { document: { updatedAt: "desc" } },
      select: { role: true, document: { select: listFields } },
    }),
  ]);
  return {
    owned: owned.map((d) => toListItem(d, "OWNER")),
    shared: shared.map((s) => toListItem(s.document, s.role)),
  };
}

export async function createDocument(
  userId: string,
  input: { title?: string; content?: JSONContent },
): Promise<DocFull> {
  const content = input.content ?? EMPTY_DOC;
  assertContentSize(content);
  const doc = await db.document.create({
    data: { ownerId: userId, title: input.title ?? DEFAULT_TITLE, content: content as Prisma.InputJsonValue },
    select: { ...summaryFields, content: true },
  });
  return toFull(doc, "OWNER");
}

export async function getDocument(userId: string, documentId: string): Promise<DocFull> {
  const { doc, role } = await loadForUser(userId, documentId);
  return toFull(doc, role);
}

export async function updateDocument(userId: string, documentId: string, input: PatchDocumentInput): Promise<DocSummary> {
  const { role } = await loadForUser(userId, documentId);
  if (!canEdit(role)) throw new ApiError("FORBIDDEN", "You have view-only access to this document");
  assertContentSize(input.content);
  const data = {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.content !== undefined ? { content: input.content as Prisma.InputJsonValue } : {}),
  };
  if (input.baseUpdatedAt === undefined) {
    // No base version: last-write-wins (DATABASE_SCHEMA.md §Concurrency).
    const doc = await db.document.update({ where: { id: documentId }, data, select: summaryFields });
    return toSummary(doc, role);
  }
  // Optimistic concurrency (E-2): compare-and-set in ONE statement, so two writers holding the
  // same base can never both succeed (a read-then-check-then-write would race).
  // updatedAt is timestamp(3) and toISOString() emits ms, so the round-trip compares exactly.
  // The transaction keeps the row lock from the update until the re-read, so the returned updatedAt
  // is OUR version, never a later writer's (returning theirs would let the next save clobber it).
  const baseUpdatedAt = new Date(input.baseUpdatedAt);
  const { count, current } = await db.$transaction(async (tx) => {
    const res = await tx.document.updateMany({ where: { id: documentId, updatedAt: baseUpdatedAt }, data });
    return { count: res.count, current: await tx.document.findUnique({ where: { id: documentId }, select: summaryFields }) };
  });
  if (!current) throw new ApiError("NOT_FOUND", "Document not found");
  if (count === 0) {
    const details: ConflictDetails = { current: toSummary(current, role) };
    throw new ApiError("CONFLICT", "This document was changed by someone else", details);
  }
  return toSummary(current, role);
}

export async function deleteDocument(userId: string, documentId: string): Promise<void> {
  const { role } = await loadForUser(userId, documentId);
  if (!isOwner(role)) throw new ApiError("FORBIDDEN", "Only the owner can delete this document");
  await db.document.delete({ where: { id: documentId } });
}

export async function listShares(userId: string, documentId: string): Promise<ShareList> {
  const { doc, role } = await loadForUser(userId, documentId);
  const [shares, { publicToken }] = await Promise.all([
    db.documentShare.findMany({
      where: { documentId },
      orderBy: { createdAt: "asc" },
      select: { role: true, user: { select: userRef } },
    }),
    db.document.findUniqueOrThrow({ where: { id: documentId }, select: { publicToken: true } }),
  ]);
  // Everyone with access may know the doc is public; only the owner gets the link itself.
  const visibility = { isPublic: publicToken !== null, publicToken: isOwner(role) ? publicToken : null };
  return { owner: doc.owner, shares, visibility };
}

export async function upsertShare(userId: string, documentId: string, input: ShareInput): Promise<ShareEntry> {
  const { doc, role } = await loadForUser(userId, documentId);
  if (!isOwner(role)) throw new ApiError("FORBIDDEN", "Only the owner can share this document");
  const target = await db.user.findUnique({ where: { email: input.email }, select: userRef });
  if (!target) throw new ApiError("NOT_FOUND", "No user with that email");
  // Ownership lives on Document.ownerId; a share row for the owner would be meaningless.
  if (target.id === doc.ownerId) throw new ApiError("VALIDATION_ERROR", "You already own this document");
  const share = await db.documentShare.upsert({
    where: { documentId_userId: { documentId, userId: target.id } },
    create: { documentId, userId: target.id, role: input.role },
    update: { role: input.role },
    select: { role: true },
  });
  return { user: target, role: share.role };
}

export async function revokeShare(userId: string, documentId: string, targetUserId: string): Promise<void> {
  const { role } = await loadForUser(userId, documentId);
  if (!isOwner(role)) throw new ApiError("FORBIDDEN", "Only the owner can change sharing");
  const { count } = await db.documentShare.deleteMany({ where: { documentId, userId: targetUserId } });
  if (count === 0) throw new ApiError("NOT_FOUND", "That user does not have access");
}
