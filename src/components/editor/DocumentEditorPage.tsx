"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError, errorMessage } from "@/lib/api-client";
import type { DocFull } from "@/modules/documents/types";
import { DocumentEditor } from "./DocumentEditor";
import { DocumentLoadError, DocumentNotFound, DocumentSkeleton } from "./DocumentStates";
import { getDocument } from "./document-api";

type LoadState =
  | { kind: "loading" }
  | { kind: "ready"; doc: DocFull }
  | { kind: "not-found" }
  | { kind: "error"; message: string };

/** Client loader: fetches the document with the session cookie and picks the right state view. */
export function DocumentEditorPage({ id }: { id: string }) {
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getDocument(id)
      .then((doc) => {
        if (!cancelled) setState({ kind: "ready", doc });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.status === 401) {
          router.replace(`/login?next=${encodeURIComponent(`/documents/${id}`)}`);
          return;
        }
        // 404 covers both "doesn't exist" and "no access" by design (API_CONTRACTS).
        if (err instanceof ApiClientError && err.status === 404) {
          setState({ kind: "not-found" });
          return;
        }
        setState({
          kind: "error",
          message: errorMessage(err, "Something went wrong loading this document."),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [id, attempt, router]);

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  switch (state.kind) {
    case "loading":
      return <DocumentSkeleton />;
    case "not-found":
      return <DocumentNotFound />;
    case "error":
      return <DocumentLoadError message={state.message} onRetry={retry} />;
    case "ready":
      return <DocumentEditor key={state.doc.id} doc={state.doc} />;
  }
}
