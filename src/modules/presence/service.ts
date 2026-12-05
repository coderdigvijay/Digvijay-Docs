import "server-only";
import { db } from "@/lib/db";
import { loadForUser } from "@/modules/documents/service";
import { PRESENCE_WINDOW_MS, type PresenceResponse } from "@/modules/documents/types";

/**
 * Heartbeat (E-4): records that `userId` has the document open and returns the OTHER users seen
 * within PRESENCE_WINDOW_MS. Requires read access (loadForUser → 404 for strangers), so presence
 * never reveals who is looking at a document you cannot see.
 */
export async function heartbeat(userId: string, documentId: string): Promise<PresenceResponse> {
  await loadForUser(userId, documentId);
  const now = new Date();
  await db.presence.upsert({
    where: { documentId_userId: { documentId, userId } },
    create: { documentId, userId, lastSeenAt: now },
    update: { lastSeenAt: now },
  });
  // Stale rows are filtered here rather than deleted; the table holds at most one row per (doc, user).
  const rows = await db.presence.findMany({
    where: { documentId, userId: { not: userId }, lastSeenAt: { gte: new Date(now.getTime() - PRESENCE_WINDOW_MS) } },
    orderBy: { user: { name: "asc" } },
    select: { user: { select: { id: true, name: true } } },
  });
  return { active: rows.map((r) => r.user) };
}
