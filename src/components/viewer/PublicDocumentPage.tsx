"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Eye, LinkIcon } from "lucide-react";
import { LogoMark } from "@/components/auth/AuthShell";
import { DocumentLoadError, DocumentSkeleton } from "@/components/editor/DocumentStates";
import { getPublicDocument } from "@/components/share/public-link-api";
import { buttonVariants } from "@/components/ui/button";
import { ApiClientError, errorMessage } from "@/lib/api-client";
import type { PublicDoc } from "@/modules/documents/types";
import { ReadOnlyDocument } from "./ReadOnlyDocument";
import { APP_NAME, tabTitle } from "@/lib/brand";

type State =
  | { kind: "loading" }
  | { kind: "ready"; doc: PublicDoc }
  | { kind: "not-found" }
  | { kind: "error"; message: string };

/** Minimal chrome for signed-out visitors — deliberately not the signed-in AppHeader. */
function PublicTopBar() {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <span className="flex items-center gap-2 text-foreground">
          <LogoMark className="size-5" />
          <span className="text-sm font-semibold tracking-tight">{APP_NAME}</span>
        </span>
        <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Sign in
        </Link>
      </div>
    </header>
  );
}

/**
 * Same message for unknown, revoked and never-public tokens: the page must not reveal whether a
 * document exists behind a link.
 */
function PublicLinkInvalid() {
  return (
    <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <LinkIcon className="size-6" aria-hidden />
      </div>
      <h1 className="text-lg font-semibold">This link is invalid or no longer shared</h1>
      <p className="text-sm text-muted-foreground">Ask the person who sent it for a new link.</p>
    </div>
  );
}

export function PublicDocumentPage({ token }: { token: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getPublicDocument(token)
      .then((doc) => !cancelled && setState({ kind: "ready", doc }))
      .catch((err: unknown) => {
        if (cancelled) return;
        // 400 (malformed token) is treated like 404 so it gives no extra signal either.
        if (err instanceof ApiClientError && (err.status === 404 || err.status === 400)) {
          setState({ kind: "not-found" });
        } else {
          setState({ kind: "error", message: errorMessage(err, "Couldn't load this document.") });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token, attempt]);

  useEffect(() => {
    if (state.kind === "ready") document.title = tabTitle(state.doc.title);
  }, [state]);

  let body: React.ReactNode;
  if (state.kind === "loading") body = <DocumentSkeleton />;
  else if (state.kind === "not-found") body = <PublicLinkInvalid />;
  else if (state.kind === "error") {
    body = (
      <DocumentLoadError
        message={state.message}
        onRetry={() => {
          setState({ kind: "loading" });
          setAttempt((n) => n + 1);
        }}
      />
    );
  } else {
    body = (
      <ReadOnlyDocument
        title={state.doc.title}
        content={state.doc.content}
        banner={
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-lg border bg-muted/50 px-4 py-3 text-sm"
          >
            <Eye className="size-4 text-muted-foreground" aria-hidden />
            <span>
              Shared by {state.doc.ownerName} · View only
            </span>
          </div>
        }
      />
    );
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <PublicTopBar />
      <main className="flex flex-1 flex-col">{body}</main>
    </div>
  );
}
