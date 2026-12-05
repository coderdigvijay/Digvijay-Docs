"use client";

import { FileTextIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_TITLE,
  ROLE_LABEL,
  type DocListItem,
  type DocSummary,
} from "@/modules/documents/types";

const dateFmt = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const timeFmt = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

function formatUpdated(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay ? `Today, ${timeFmt.format(d)}` : dateFmt.format(d);
}

type Props = {
  id: string;
  title: string;
  docs: DocListItem[];
  variant: "owned" | "shared";
  empty: ReactNode;
  /** Active search text; when set and `docs` is empty, a "no match" message replaces `empty`. */
  query?: string;
  onDelete?: (doc: DocSummary) => void;
};

/** One dashboard list ("My documents" / "Shared with me"). Rows render in the order given. */
export function DocumentSection({
  id,
  title,
  docs,
  variant,
  empty,
  query,
  onDelete,
}: Props) {
  const searching = Boolean(query?.trim());
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 id={id} className="text-sm font-semibold tracking-tight">
          {title}
        </h2>
        {docs.length > 0 && (
          <span className="text-xs tabular-nums text-muted-foreground">
            {docs.length} {docs.length === 1 ? "document" : "documents"}
          </span>
        )}
      </div>
      {docs.length === 0 ? (
        searching ? (
          <p className="rounded-xl border border-dashed border-border bg-card/50 px-6 py-6 text-center text-sm text-muted-foreground">
            No documents match &ldquo;{query?.trim()}&rdquo;
          </p>
        ) : (
          empty
        )
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {docs.map((doc) => (
            <li
              key={doc.id}
              className="group relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60"
            >
              <FileTextIcon
                className="size-4 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                {/* The stretched link makes the whole row clickable while keeping one tab stop. */}
                <Link
                  href={`/documents/${doc.id}`}
                  className="block truncate text-sm font-medium text-foreground outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                >
                  {doc.title || DEFAULT_TITLE}
                </Link>
                {doc.preview ? (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {doc.preview}
                  </p>
                ) : (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground italic">
                    Empty document
                  </p>
                )}
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {variant === "shared" && <>Owned by {doc.owner.name} · </>}
                  <span className="tabular-nums">
                    <time dateTime={doc.updatedAt}>
                      {formatUpdated(doc.updatedAt)}
                    </time>
                  </span>
                </p>
              </div>
              {variant === "shared" && (
                <Badge
                  variant={doc.role === "EDITOR" ? "secondary" : "outline"}
                  className="shrink-0"
                >
                  {ROLE_LABEL[doc.role]}
                </Badge>
              )}
              {variant === "owned" && onDelete && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${doc.title || DEFAULT_TITLE}`}
                  onClick={() => onDelete(doc)}
                  className="relative z-10 text-muted-foreground opacity-100 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <Trash2Icon strokeWidth={1.75} aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card/50 px-6 py-8 text-center">
      <p className="text-sm font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        {body}
      </p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function DocumentSectionSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="space-y-3">
      <div className="h-4 w-28 animate-pulse rounded bg-muted" />
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <div className="size-4 animate-pulse rounded bg-muted" />
            <div className="flex-1 space-y-1.5">
              <div
                className="h-3.5 animate-pulse rounded bg-muted"
                style={{ width: `${55 - i * 12}%` }}
              />
              <div className="h-3 w-24 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
