"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { JSONContent } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { ArrowLeft, Eye, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { ApiClientError, errorMessage } from "@/lib/api-client";
import { useAutosave } from "@/hooks/useAutosave";
import { editorExtensions } from "@/modules/editor/extensions";
import {
  CONTENT_MAX_BYTES,
  DEFAULT_TITLE,
  formatMb,
  type ConflictDetails,
  type DocFull,
} from "@/modules/documents/types";
import { canEdit as canEditRole, isOwner as isOwnerRole } from "@/modules/permissions";
import { ShareDialog } from "@/components/share/ShareDialog";
import { PresenceAvatars } from "@/components/presence/PresenceAvatars";
import { Button } from "@/components/ui/button";
import { ConflictBanner } from "./ConflictBanner";
import { EditorToolbar } from "./EditorToolbar";
import { ExportMenu } from "./ExportMenu";
import { RoleBadge } from "./RoleBadge";
import { SaveStatus } from "./SaveStatus";
import { TitleInput } from "./TitleInput";
import { getDocument, restoreVersion, updateDocument } from "./document-api";
import { PROSE_CLASSES } from "./prose-classes";
import { useSaveVersion } from "./useSaveVersion";
import { VersionHistory } from "./VersionHistory";
import { WordCount } from "./WordCount";
import "./editor.css";
import "./print.css";
import { tabTitle } from "@/lib/brand";

// Client-only UI extensions. They add no nodes/marks, so they stay out of the shared content
// schema in modules/editor/extensions.ts (which the server validates against).
const clientExtensions = [
  ...editorExtensions,
  Placeholder.configure({ placeholder: "Start writing…" }),
  CharacterCount,
];

type Conflict = { changedAt: string | null };

/** A 409 from a PATCH carrying baseUpdatedAt means someone else wrote first (E-2). */
function asConflict(err: unknown): Conflict | null {
  if (!(err instanceof ApiClientError) || err.status !== 409) return null;
  const current = (err.details as Partial<ConflictDetails> | undefined)?.current;
  return { changedAt: typeof current?.updatedAt === "string" ? current.updatedAt : null };
}

function contentTooLarge(content: JSONContent) {
  return new Blob([JSON.stringify(content)]).size > CONTENT_MAX_BYTES;
}

export function DocumentEditor({ doc }: { doc: DocFull }) {
  // Same pure rules the server enforces, so UI and API can never disagree about a role.
  const canEdit = canEditRole(doc.role);
  const isOwner = isOwnerRole(doc.role);
  const [title, setTitle] = useState(doc.title);
  // Bumped after a restore/reload to remount TitleInput, which keeps its own draft/saved state.
  const [titleKey, setTitleKey] = useState(0);
  // Whether the most recent autosave attempt succeeded; lets callers tell if a flush persisted.
  const lastSaveOkRef = useRef(true);

  // E-2 optimistic concurrency: the server's updatedAt as last seen by this tab.
  const baseUpdatedAtRef = useRef(doc.updatedAt);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  // Mirrors `conflict` synchronously so onUpdate/shortcuts stop autosaving without waiting a render.
  const conflictRef = useRef(false);
  const [resolving, setResolving] = useState<"reload" | "overwrite" | null>(null);
  // Content and title PATCHes share one queue: two concurrent writes from this tab would carry the
  // same baseUpdatedAt and the second would 409 against our own first write.
  const writeChainRef = useRef<Promise<unknown>>(Promise.resolve());

  const enterConflict = useCallback((next: Conflict) => {
    conflictRef.current = true;
    setConflict(next);
  }, []);

  const clearConflict = useCallback(() => {
    conflictRef.current = false;
    setConflict(null);
  }, []);

  /** `base`: undefined = last seen updatedAt; null = omit (last-write-wins). */
  const patchDocument = useCallback(
    (patch: { title?: string; content?: JSONContent }, base?: string | null) => {
      const write = async () => {
        const baseUpdatedAt = base === undefined ? baseUpdatedAtRef.current : (base ?? undefined);
        try {
          const summary = await updateDocument(doc.id, { ...patch, baseUpdatedAt });
          baseUpdatedAtRef.current = summary.updatedAt;
          return summary;
        } catch (err) {
          const found = asConflict(err);
          if (found) enterConflict(found);
          throw err;
        }
      };
      const result = writeChainRef.current.then(write, write);
      writeChainRef.current = result.catch(() => undefined);
      return result;
    },
    [doc.id, enterConflict],
  );

  const save = useCallback(
    async (content: JSONContent) => {
      lastSaveOkRef.current = false;
      // Mirror the server's content limit so the user gets a clear message without a round-trip.
      if (contentTooLarge(content)) {
        throw new ApiClientError(413, "PAYLOAD_TOO_LARGE", `This document is over the ${formatMb(CONTENT_MAX_BYTES)} limit.`);
      }
      await patchDocument({ content });
      lastSaveOkRef.current = true;
    },
    [patchDocument],
  );

  const autosave = useAutosave<JSONContent>({
    save,
    onError: (err) => {
      if (asConflict(err)) {
        // No retry loop: drop the queued value so neither the debounce timer, unmount nor
        // beforeunload can re-send it. The content stays on screen for Overwrite.
        autosave.cancel();
        return;
      }
      const message = errorMessage(err, "Couldn't save your changes.");
      toast.error(message, { id: "autosave-error" });
    },
  });
  const { schedule, flush, cancel } = autosave;

  const saveTitle = useCallback(
    async (next: string) => {
      await patchDocument({ title: next });
    },
    [patchDocument],
  );

  const editor = useEditor(
    {
      extensions: clientExtensions,
      content: doc.content,
      editable: canEdit,
      // Required with SSR in Tiptap 3 to avoid hydration mismatches.
      immediatelyRender: false,
      // The toolbar subscribes via useEditorState; don't re-render the whole page per keystroke.
      shouldRerenderOnTransaction: false,
      editorProps: {
        attributes: {
          class: PROSE_CLASSES,
          "aria-label": "Document content",
          ...(canEdit ? {} : { "aria-readonly": "true" }),
        },
      },
      // While a conflict is unresolved, edits stay local; Overwrite sends whatever is on screen.
      onUpdate: ({ editor: e }) => {
        if (!conflictRef.current) schedule(e.getJSON());
      },
    },
    [doc.id],
  );

  // Version snapshots are taken from what the server has stored, so unsaved edits must land first.
  const flushPending = useCallback(async () => {
    if (conflictRef.current) {
      throw new ApiClientError(409, "CONFLICT", "Resolve the edit conflict first (Reload or Overwrite).");
    }
    await flush();
    if (!lastSaveOkRef.current) {
      throw new ApiClientError(0, "UNSAVED_CHANGES", "Your latest changes aren't saved yet. Retry saving first.");
    }
  }, [flush]);

  const { saving: savingVersion, saveVersion } = useSaveVersion(doc.id, flushPending);

  const restore = useCallback(
    async (versionId: string) => {
      if (!editor) return false;
      // Freeze editing so no new autosave can be queued while the restore is in flight.
      editor.setEditable(false, false);
      // Wait for any in-flight PATCH: if it landed after the restore it would overwrite it.
      await flush();
      // Drop anything still queued (e.g. a failed save) so a later retry can't clobber the restore.
      const hadUnsaved = !lastSaveOkRef.current;
      cancel();
      try {
        const restored = await restoreVersion(doc.id, versionId);
        // emitUpdate:false keeps onUpdate from scheduling a redundant autosave of restored content.
        editor.commands.setContent(restored.content, { emitUpdate: false });
        cancel();
        lastSaveOkRef.current = true;
        baseUpdatedAtRef.current = restored.updatedAt;
        // The restored state is now the server's latest, so any pending conflict is moot.
        clearConflict();
        setTitle(restored.title);
        setTitleKey((k) => k + 1);
        toast.success("Version restored.");
        return true;
      } catch (err) {
        // The restore didn't happen, so re-queue the on-screen edits we dropped above.
        if (hadUnsaved && !conflictRef.current) schedule(editor.getJSON());
        toast.error(errorMessage(err, "Couldn't restore this version."));
        return false;
      } finally {
        editor.setEditable(canEdit, false);
      }
    },
    [editor, flush, cancel, schedule, doc.id, canEdit, clearConflict],
  );

  const reloadLatest = useCallback(async () => {
    if (!editor) return;
    setResolving("reload");
    editor.setEditable(false, false);
    try {
      const fresh = await getDocument(doc.id);
      cancel();
      editor.commands.setContent(fresh.content, { emitUpdate: false });
      baseUpdatedAtRef.current = fresh.updatedAt;
      lastSaveOkRef.current = true;
      setTitle(fresh.title);
      setTitleKey((k) => k + 1);
      clearConflict();
      toast.success("Loaded the latest version.");
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't load the latest version."));
    } finally {
      editor.setEditable(canEdit, false);
      setResolving(null);
    }
  }, [editor, doc.id, cancel, canEdit, clearConflict]);

  const overwrite = useCallback(async () => {
    if (!editor || !conflict) return;
    const content = editor.getJSON();
    if (contentTooLarge(content)) {
      toast.error(`This document is over the ${formatMb(CONTENT_MAX_BYTES)} limit.`);
      return;
    }
    setResolving("overwrite");
    // Frozen so nothing typed mid-request is silently left out of the overwrite.
    editor.setEditable(false, false);
    try {
      // Base = the server's current updatedAt from the 409, so this write wins unless yet another
      // change lands first (then we get a fresh 409 and the banner updates).
      await patchDocument({ content }, conflict.changedAt);
      cancel();
      lastSaveOkRef.current = true;
      clearConflict();
      toast.success("Your version was saved.");
    } catch (err) {
      if (!asConflict(err)) toast.error(errorMessage(err, "Couldn't save your version."));
    } finally {
      editor.setEditable(canEdit, false);
      setResolving(null);
    }
  }, [editor, conflict, patchDocument, cancel, canEdit, clearConflict]);

  // Ctrl/Cmd+S saves now instead of opening the browser's "Save page" dialog.
  useEffect(() => {
    if (!canEdit) return;
    const onKeyDown = (event: KeyboardEvent) => {
      // Shift is excluded: Ctrl+Shift+S is the strikethrough shortcut.
      if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
      if (event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      if (conflictRef.current) {
        toast.error("Resolve the edit conflict first (Reload or Overwrite).", { id: "conflict-save" });
        return;
      }
      // A focused title input commits on blur, so Ctrl+S saves a title edit too.
      const active = document.activeElement;
      if (active instanceof HTMLInputElement) active.blur();
      void flush();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canEdit, flush]);

  // Autosave was cancelled on conflict, so its own beforeunload guard no longer fires.
  useEffect(() => {
    if (!conflict) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [conflict]);

  useEffect(() => {
    document.title = tabTitle(title || DEFAULT_TITLE);
  }, [title]);

  return (
    <div className="flex flex-1 flex-col">
      <div data-print-hide className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2">
          <Link
            href="/documents"
            aria-label="Back to documents"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </Link>
          <div className="min-w-0 flex-1">
            <TitleInput
              key={titleKey}
              saveTitle={saveTitle}
              initialTitle={title}
              readOnly={!canEdit}
              onSaved={setTitle}
            />
          </div>
          <PresenceAvatars documentId={doc.id} />
          <RoleBadge role={doc.role} />
          {canEdit &&
            (conflict ? (
              <span className="min-w-24 text-sm whitespace-nowrap text-destructive">Not saved</span>
            ) : (
              <SaveStatus status={autosave.status} savedAt={autosave.savedAt} onRetry={autosave.retry} />
            ))}
          <ExportMenu editor={editor} title={title} />
          {canEdit && (
            <Button
              size="sm"
              variant="ghost"
              aria-label="Save version"
              title="Save a version you can restore later"
              disabled={savingVersion}
              onClick={() => void saveVersion()}
            >
              {savingVersion ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
              <span className="hidden sm:inline">Save version</span>
            </Button>
          )}
          <VersionHistory
            docId={doc.id}
            canEdit={canEdit}
            onSaveVersion={saveVersion}
            savingVersion={savingVersion}
            onRestore={restore}
          />
          <ShareDialog docId={doc.id} canManage={isOwner} />
        </div>
        {canEdit && (
          <div className="mx-auto max-w-5xl px-4 pb-2">
            <EditorToolbar editor={editor} />
          </div>
        )}
      </div>

      <div data-print-root className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:py-10">
        <h1 data-print-title className="hidden">
          {title || DEFAULT_TITLE}
        </h1>
        {!canEdit && (
          <div
            role="status"
            data-print-hide
            className="mb-4 flex items-center gap-2 rounded-lg border bg-muted/60 px-4 py-2.5 text-sm text-muted-foreground"
          >
            <Eye className="size-4 shrink-0" aria-hidden />
            <span>
              <span className="font-medium text-foreground">View only.</span> {doc.owner.name} shared this
              document with you as a viewer.
            </span>
          </div>
        )}
        {canEdit && conflict && (
          <ConflictBanner
            changedAt={conflict.changedAt}
            resolving={resolving}
            onReload={() => void reloadLatest()}
            onOverwrite={() => void overwrite()}
          />
        )}
        <div data-print-page className="rounded-xl border bg-card shadow-xs">
          {editor ? (
            <EditorContent editor={editor} />
          ) : (
            <div className="min-h-[60vh] animate-pulse px-12 py-10" aria-hidden>
              <div className="mb-4 h-6 w-2/3 rounded bg-muted" />
              <div className="mb-2 h-4 w-full rounded bg-muted" />
              <div className="h-4 w-5/6 rounded bg-muted" />
            </div>
          )}
        </div>
        <div
          data-print-hide
          className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground"
        >
          <WordCount editor={editor} />
          {canEdit && <span>Changes save automatically · Ctrl+S to save now</span>}
        </div>
      </div>
    </div>
  );
}
