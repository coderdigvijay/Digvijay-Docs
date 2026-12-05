"use client";

import { useCallback, useState } from "react";
import { ExternalLink, History, Loader2, RotateCcw, Save } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { errorMessage } from "@/lib/api-client";
import type { DocVersion } from "@/modules/documents/types";
import { getVersions } from "./document-api";

const timestampFmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });


type Props = {
  docId: string;
  /** Owner/Editor. Viewers get the list only; the server enforces this regardless (403). */
  canEdit: boolean;
  /** Shared save-version action (useSaveVersion) — the header button calls the same one. */
  onSaveVersion: () => Promise<DocVersion | null>;
  savingVersion: boolean;
  /** Restores a version into the editor. Resolves true on success (the parent shows the toasts). */
  onRestore: (versionId: string) => Promise<boolean>;
};

type ListState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; versions: DocVersion[] };

/** Version history panel (F-8): save a snapshot, list snapshots, restore with a confirm step. */
export function VersionHistory({ docId, canEdit, onSaveVersion, savingVersion: saving, onRestore }: Props) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<ListState>({ kind: "loading" });
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setList((prev) => (prev.kind === "ready" ? prev : { kind: "loading" }));
    try {
      setList({ kind: "ready", versions: await getVersions(docId) });
    } catch (err) {
      setList({ kind: "error", message: errorMessage(err, "Couldn't load version history.") });
    }
  }, [docId]);

  // Fetch on open (event-driven, like ShareDialog) so the list is fresh every time.
  function handleOpenChange(next: boolean) {
    // Don't let the dialog close mid-restore; the editor is being replaced underneath it.
    if (!next && restoringId) return;
    setOpen(next);
    setConfirmingId(null);
    if (next) void load();
  }

  async function handleSave() {
    const version = await onSaveVersion();
    if (!version) return;
    setList((prev) => ({
      kind: "ready",
      versions: [version, ...(prev.kind === "ready" ? prev.versions : [])],
    }));
  }

  async function handleRestore(versionId: string) {
    setRestoringId(versionId);
    const ok = await onRestore(versionId);
    setRestoringId(null);
    setConfirmingId(null);
    if (ok) setOpen(false);
  }

  const busy = saving || restoringId !== null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button size="sm" variant="ghost" aria-label="Version history" />}>
        <History aria-hidden />
        <span className="hidden sm:inline">History</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Version history</DialogTitle>
          <DialogDescription>
            {canEdit
              ? "Save a snapshot of this document, or restore an earlier one. Restoring saves the current state as a version first."
              : "Snapshots of this document. Only owners and editors can restore."}
          </DialogDescription>
        </DialogHeader>

        {canEdit && (
          <Button onClick={() => void handleSave()} disabled={busy} className="self-start">
            {saving ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
            {saving ? "Saving version…" : "Save version"}
          </Button>
        )}

        <div aria-live="polite" aria-busy={list.kind === "loading"} className="max-h-[50vh] overflow-y-auto">
          {list.kind === "loading" && (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Loading versions…
            </div>
          )}
          {list.kind === "error" && (
            <div role="alert" className="flex items-center justify-between gap-2 py-4 text-sm">
              <span className="text-destructive">{list.message}</span>
              <Button size="sm" variant="outline" onClick={() => void load()}>
                Try again
              </Button>
            </div>
          )}
          {list.kind === "ready" && list.versions.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No versions yet.{canEdit && " Use “Save version” to create a snapshot you can restore later."}
            </p>
          )}
          {list.kind === "ready" && list.versions.length > 0 && (
            <ul className="divide-y" aria-label="Saved versions">
              {list.versions.map((v) => {
                const when = timestampFmt.format(new Date(v.createdAt));
                const confirming = confirmingId === v.id;
                const restoring = restoringId === v.id;
                return (
                  <li key={v.id} className="py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          <time dateTime={v.createdAt}>{when}</time>
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {v.createdBy.name} · {v.title}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                      {/* Read-only snapshot view (E-7); opens in a new tab so the editor stays put. */}
                      <a
                        href={`/documents/${encodeURIComponent(docId)}/versions/${encodeURIComponent(v.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open version from ${when} in a new tab`}
                        className={buttonVariants({ size: "sm", variant: "ghost" })}
                      >
                        <ExternalLink aria-hidden />
                        Open
                      </a>
                      {canEdit && !confirming && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => setConfirmingId(v.id)}
                          aria-label={`Restore version from ${when}`}
                        >
                          <RotateCcw aria-hidden />
                          Restore
                        </Button>
                      )}
                      </div>
                    </div>
                    {canEdit && confirming && (
                      <div
                        role="group"
                        aria-label={`Confirm restoring the version from ${when}`}
                        className="mt-2 rounded-lg border bg-muted/60 p-3 text-sm"
                      >
                        <p>Replace the current content with this version? The current state is saved as a version first.</p>
                        <div className="mt-2 flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={restoring}
                            onClick={() => setConfirmingId(null)}
                          >
                            Cancel
                          </Button>
                          <Button size="sm" disabled={restoring} onClick={() => void handleRestore(v.id)} autoFocus>
                            {restoring && <Loader2 className="animate-spin" aria-hidden />}
                            {restoring ? "Restoring…" : "Restore this version"}
                          </Button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
