"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ApiClientError, apiFetch, errorMessage } from "@/lib/api-client";
import {
  DEFAULT_TITLE,
  type DocSummary,
  type DocumentList,
} from "@/modules/documents/types";
import { DashboardToolbar } from "./DashboardToolbar";
import { DeleteDocumentDialog } from "./DeleteDocumentDialog";
import { applyDocumentView, type DocSort } from "./filter-documents";
import {
  DocumentSection,
  DocumentSectionSkeleton,
  EmptyState,
} from "./DocumentSection";
import { ImportButton } from "./ImportButton";
import { NewDocumentButton } from "./NewDocumentButton";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: DocumentList };

export function Dashboard() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [pendingDelete, setPendingDelete] = useState<DocSummary | null>(null);

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<DocSort>("updated");

  // Bumping this re-runs the fetch effect (used by "Try again").
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch<DocumentList>("/api/documents", { cache: "no-store" }).then(
      (data) => {
        if (!cancelled) setState({ status: "ready", data });
      },
      (err: unknown) => {
        if (cancelled) return;
        // Session expired since the page was served: send the user back through login.
        if (err instanceof ApiClientError && err.status === 401) {
          router.replace("/login?next=/documents");
          return;
        }
        setState({
          status: "error",
          message: errorMessage(err, "Couldn't load your documents."),
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [reloadKey, router]);

  const view = useMemo(() => {
    if (state.status !== "ready") return null;
    return {
      owned: applyDocumentView(state.data.owned, query, sort, DEFAULT_TITLE),
      shared: applyDocumentView(state.data.shared, query, sort, DEFAULT_TITLE),
    };
  }, [state, query, sort]);

  function retry() {
    setState({ status: "loading" });
    setReloadKey((k) => k + 1);
  }

  function removeLocally(id: string) {
    setState((s) =>
      s.status === "ready"
        ? {
            ...s,
            data: { ...s.data, owned: s.data.owned.filter((d) => d.id !== id) },
          }
        : s,
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Documents</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your documents and the ones shared with you.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-3">
          <ImportButton />
          <NewDocumentButton />
        </div>
      </div>

      {state.status === "loading" && (
        <div role="status" aria-live="polite" className="space-y-10">
          <span className="sr-only">Loading documents…</span>
          <DocumentSectionSkeleton rows={3} />
          <DocumentSectionSkeleton rows={2} />
        </div>
      )}

      {state.status === "error" && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-card px-6 py-8 text-center"
        >
          <p className="text-sm font-medium text-destructive">
            {state.message}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Check your connection and try again.
          </p>
          <Button variant="outline" className="mt-4" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {state.status === "ready" && view && (
        <>
          <DashboardToolbar
            query={query}
            onQueryChange={setQuery}
            sort={sort}
            onSortChange={setSort}
          />
          <div className="space-y-10">
            <DocumentSection
              id="my-documents"
              title="My documents"
              variant="owned"
              docs={view.owned}
              query={query}
              onDelete={setPendingDelete}
              empty={
                <EmptyState
                  title="No documents yet"
                  body="Start a blank document or import a .txt, .md or .docx file to get going."
                  action={<NewDocumentButton variant="outline" />}
                />
              }
            />
            <DocumentSection
              id="shared-with-me"
              title="Shared with me"
              variant="shared"
              docs={view.shared}
              query={query}
              empty={
                <EmptyState
                  title="Nothing shared with you yet"
                  body="When someone shares a document with you, it shows up here with their name and your access level."
                />
              }
            />
          </div>
        </>
      )}

      <DeleteDocumentDialog
        doc={pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        onDeleted={removeLocally}
      />
    </main>
  );
}
