"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import {
  PRESENCE_HEARTBEAT_MS,
  type PresenceResponse,
  type PresenceUser,
} from "@/modules/documents/types";

/**
 * Heartbeats presence on a document while mounted and the tab is visible, and returns the
 * other users currently viewing it. Presence is non-critical: errors are ignored quietly.
 */
export function usePresence(documentId: string): PresenceUser[] {
  const [active, setActive] = useState<PresenceUser[]>([]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;

    const beat = async () => {
      try {
        const res = await apiFetch<PresenceResponse>(
          `/api/documents/${encodeURIComponent(documentId)}/presence`,
          { method: "POST" },
        );
        if (!cancelled) setActive(Array.isArray(res?.active) ? res.active : []);
      } catch {
        // Non-critical: keep the last known list rather than surfacing an error.
      }
    };

    const start = () => {
      if (timer !== undefined) return;
      void beat();
      timer = setInterval(() => void beat(), PRESENCE_HEARTBEAT_MS);
    };
    const stop = () => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    };
    // Hidden tabs stop heartbeating so the user ages out of others' lists after the window.
    const onVisibility = () => (document.hidden ? stop() : start());

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [documentId]);

  return active;
}
