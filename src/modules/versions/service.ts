import "server-only";
import type { JSONContent } from "@tiptap/core";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { canEdit } from "@/modules/permissions";
import { getDocument, loadForUser } from "@/modules/documents/service";
import type { DocFull, DocVersion, DocVersionFull } from "@/modules/documents/types";

const versionFields = {
  id: true,
  title: true,
  createdAt: true,
  createdBy: { select: { id: true, name: true, email: true } },
} as const;

type VersionRow = { id: string; title: string; createdAt: Date; createdBy: DocVersion["createdBy"] };

function toVersion(row: VersionRow): DocVersion {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

const READ_ONLY = "You have view-only access to this document";

/** Any reader (including Viewers) may see the history; read access is enforced by loadForUser (404). */
export async function listVersions(userId: string, documentId: string): Promise<DocVersion[]> {
  await loadForUser(userId, documentId);
  const rows = await db.documentVersion.findMany({
    where: { documentId },
    // id as tie-breaker keeps the order stable when two snapshots share a millisecond.
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: versionFields,
  });
  return rows.map(toVersion);
}

/** One snapshot with content, for the read-only version view. Same read rule as the list. */
export async function getVersion(userId: string, documentId: string, versionId: string): Promise<DocVersionFull> {
  const { role } = await loadForUser(userId, documentId);
  // Scoped to documentId so a version id from another document is a plain 404.
  const row = await db.documentVersion.findFirst({
    where: { id: versionId, documentId },
    select: { ...versionFields, content: true },
  });
  if (!row) throw new ApiError("NOT_FOUND", "Version not found");
  const { content, ...rest } = row;
  return { ...toVersion(rest), content: content as JSONContent, documentId, role };
}

export async function saveVersion(userId: string, documentId: string): Promise<DocVersion> {
  const { doc, role } = await loadForUser(userId, documentId);
  if (!canEdit(role)) throw new ApiError("FORBIDDEN", READ_ONLY);
  const row = await db.documentVersion.create({
    data: { documentId, title: doc.title, content: doc.content as Prisma.InputJsonValue, createdById: userId },
    select: versionFields,
  });
  return toVersion(row);
}

/**
 * Overwrites the document with a version. The current state is snapshotted first, inside the same
 * transaction, so a restore is itself undoable and can never lose the pre-restore content.
 */
export async function restoreVersion(userId: string, documentId: string, versionId: string): Promise<DocFull> {
  const { role } = await loadForUser(userId, documentId);
  if (!canEdit(role)) throw new ApiError("FORBIDDEN", READ_ONLY);

  await db.$transaction(async (tx) => {
    // Scoped to documentId: a version id from another document is indistinguishable from a missing one.
    const version = await tx.documentVersion.findFirst({
      where: { id: versionId, documentId },
      select: { title: true, content: true },
    });
    if (!version) throw new ApiError("NOT_FOUND", "Version not found");
    // Re-read inside the transaction so the snapshot reflects the state actually being overwritten.
    const current = await tx.document.findUniqueOrThrow({
      where: { id: documentId },
      select: { title: true, content: true },
    });
    await tx.documentVersion.create({
      data: {
        documentId,
        title: current.title,
        content: current.content as Prisma.InputJsonValue,
        createdById: userId,
      },
    });
    await tx.document.update({
      where: { id: documentId },
      data: { title: version.title, content: version.content as Prisma.InputJsonValue },
    });
  });

  return getDocument(userId, documentId);
}
