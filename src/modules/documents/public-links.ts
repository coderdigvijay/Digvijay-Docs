import "server-only";
import { randomBytes } from "node:crypto";
import type { JSONContent } from "@tiptap/core";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { isOwner } from "@/modules/permissions";
import { loadForUser } from "./service";
import type { PublicDoc, Visibility } from "./types";

// 128 random bits: a public link must be unguessable, which cuid document ids are not.
const newToken = () => randomBytes(16).toString("base64url");
const TOKEN_SHAPE = /^[A-Za-z0-9_-]{22}$/;

/** Owner-only. Turning public on issues a fresh token; turning it off revokes every old link. */
export async function setVisibility(userId: string, documentId: string, isPublic: boolean): Promise<Visibility> {
  const { role } = await loadForUser(userId, documentId);
  if (!isOwner(role)) throw new ApiError("FORBIDDEN", "Only the owner can change link sharing");
  const current = await db.document.findUniqueOrThrow({ where: { id: documentId }, select: { publicToken: true } });
  // Idempotent: re-enabling an already public doc keeps the existing link working.
  const publicToken = isPublic ? (current.publicToken ?? newToken()) : null;
  if (publicToken !== current.publicToken) {
    // Raw SQL on purpose: Prisma's @updatedAt would bump updatedAt, and the editor's optimistic
    // concurrency (E-2) would then report a false "changed by someone else" conflict to the owner.
    await db.$executeRaw`UPDATE "Document" SET "publicToken" = ${publicToken} WHERE "id" = ${documentId}`;
  }
  return { isPublic, publicToken };
}

/** Anonymous read by token. Unknown, malformed and revoked tokens are all the same 404. */
export async function getPublicDocument(token: string): Promise<PublicDoc> {
  if (!TOKEN_SHAPE.test(token)) throw new ApiError("NOT_FOUND", "Link not found");
  const doc = await db.document.findUnique({
    where: { publicToken: token },
    select: { title: true, content: true, updatedAt: true, owner: { select: { name: true } } },
  });
  if (!doc) throw new ApiError("NOT_FOUND", "Link not found");
  // Deliberately no ids, emails or roles: a public viewer learns only what is on the page.
  return {
    title: doc.title,
    content: doc.content as JSONContent,
    updatedAt: doc.updatedAt.toISOString(),
    ownerName: doc.owner.name,
  };
}
