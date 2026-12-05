"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { History } from "lucide-react";
import { DocumentLoadError, DocumentNotFound, DocumentSkeleton } from "@/components/editor/DocumentStates";
import { buttonVariants } from "@/components/ui/button";
import { ApiClientError, apiFetch, errorMessage } from "@/lib/api-client";
import type { DocVersionFull } from "@/modules/documents/types";
import { ReadOnlyDocument } from "./ReadOnlyDocument";
import { tabTitle } from "@/lib/brand";

type State =
  | { kind: "loading" }
  | { kind: "ready"; version: DocVersionFull }
  | { kind: "not-found" }
  | { kind: "error"; message: string };

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function VersionViewPage({ documentId, versionId }: { documentId: string; versionId: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiFetch<DocVersionFull>(`/api/documents/${documentId}/versions/${versionId}`)
      .then((version) => !cancelled && setState({ kind: "ready", version }))
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.status === 401) {
          router.replace(`/login?next=${encodeURIComponent(`/documents/${documentId}/versions/${versionId}`)}`);
        } else if (err instanceof ApiClientError && err.status === 404) {
          setState({ kind: "not-found" });
        } else {
          setState({ kind: "error", message: errorMessage(err, "Couldn't load this version.") });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [documentId, versionId, attempt, router]);

  useEffect(() => {
    if (state.kind === "ready") document.title = tabTitle(`${state.version.title} (version)`);
  }, [state]);

  if (state.kind === "loading") return <DocumentSkeleton />;
  if (state.kind === "not-found") return <DocumentNotFound />;
  if (state.kind === "error") {
    return (
      <DocumentLoadError
        message={state.message}
        onRetry={() => {
          setState({ kind: "loading" });
          setAttempt((n) => n + 1);
        }}
      />
    );
  }

  const { version } = state;
  return (
    <ReadOnlyDocument
      title={version.title}
      content={version.content}
      banner={
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/50 px-4 py-3 text-sm"
        >
          <span className="flex items-center gap-2">
            <History className="size-4 text-muted-foreground" aria-hidden />
            <span>
              Saved version from <time dateTime={version.createdAt}>{formatWhen(version.createdAt)}</time> by{" "}
              {version.createdBy.name}. Read-only.
            </span>
          </span>
          <Link href={`/documents/${documentId}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Open current document
          </Link>
        </div>
      }
    />
  );
}
