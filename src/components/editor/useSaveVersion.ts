"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api-client";
import type { DocVersion } from "@/modules/documents/types";
import { createVersion } from "./document-api";

/**
 * The one "Save version" action (F-8 / E-6), shared by the editor header button and the History
 * dialog so both behave identically. The server snapshots what is STORED, so pending autosaves are
 * flushed first; `flushPending` rejects when the latest edits couldn't be saved, and we refuse then.
 */
export function useSaveVersion(docId: string, flushPending: () => Promise<void>) {
  const [saving, setSaving] = useState(false);
  // Guards double-clicks across both buttons before the `saving` state re-renders.
  const busyRef = useRef(false);

  const saveVersion = useCallback(async (): Promise<DocVersion | null> => {
    if (busyRef.current) return null;
    busyRef.current = true;
    setSaving(true);
    try {
      await flushPending();
      const version = await createVersion(docId);
      toast.success("Version saved.");
      return version;
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't save a version."));
      return null;
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }, [docId, flushPending]);

  return { saving, saveVersion };
}
