"use client";

import { Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  /** Server's updatedAt from the 409 details; null if the server didn't say. */
  changedAt: string | null;
  resolving: "reload" | "overwrite" | null;
  onReload: () => void;
  onOverwrite: () => void;
};

function formatWhen(iso: string) {
  const date = new Date(iso);
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

/** Edit conflict (E-2). Deliberately not dismissable: autosave stays off until the user picks one. */
export function ConflictBanner({ changedAt, resolving, onReload, onOverwrite }: Props) {
  const busy = resolving !== null;
  return (
    <div
      role="alert"
      data-print-hide
      className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm"
    >
      <div className="flex items-start gap-2">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-foreground">
            This document was changed elsewhere{changedAt ? ` at ${formatWhen(changedAt)}` : ""} — by someone else
            or in another tab. Your recent changes are not saved.
          </p>
          <p className="mt-1 text-muted-foreground">
            Reload to get the latest version (your unsaved changes will be lost) — or Overwrite to keep yours.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={onReload}>
              {resolving === "reload" && <Loader2 className="animate-spin" aria-hidden />}
              Reload latest
            </Button>
            <Button size="sm" variant="destructive" disabled={busy} onClick={onOverwrite}>
              {resolving === "overwrite" && <Loader2 className="animate-spin" aria-hidden />}
              Overwrite with mine
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
