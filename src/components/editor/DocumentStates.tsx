import Link from "next/link";
import { FileQuestion, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

export function DocumentSkeleton() {
  return (
    <div className="flex flex-1 flex-col" aria-busy="true" aria-label="Loading document">
      <div className="border-b">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <div className="size-8 rounded-md bg-muted" />
          <div className="h-6 w-64 animate-pulse rounded bg-muted" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <div className="min-h-[60vh] animate-pulse rounded-xl border bg-card px-12 py-10">
          <div className="mb-6 h-8 w-1/2 rounded bg-muted" />
          <div className="mb-3 h-4 w-full rounded bg-muted" />
          <div className="mb-3 h-4 w-11/12 rounded bg-muted" />
          <div className="h-4 w-4/6 rounded bg-muted" />
        </div>
      </div>
      <span className="sr-only">Loading document…</span>
    </div>
  );
}

function StateShell({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">{icon}</div>
      <h1 className="text-lg font-semibold">{title}</h1>
      {children}
    </div>
  );
}

export function DocumentNotFound() {
  return (
    <StateShell icon={<FileQuestion className="size-6" aria-hidden />} title="Document not found">
      <p className="text-sm text-muted-foreground">
        This document doesn&apos;t exist, or you don&apos;t have access to it. Ask the owner to share it with you.
      </p>
      <Link href="/documents" className={buttonVariants({ variant: "outline" })}>
        Back to documents
      </Link>
    </StateShell>
  );
}

export function DocumentLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <StateShell icon={<TriangleAlert className="size-6" aria-hidden />} title="Couldn't open this document">
      <p className="text-sm text-muted-foreground" role="alert">
        {message}
      </p>
      <div className="flex gap-2">
        <Button onClick={onRetry}>Try again</Button>
        <Link href="/documents" className={buttonVariants({ variant: "outline" })}>
          Back to documents
        </Link>
      </div>
    </StateShell>
  );
}
