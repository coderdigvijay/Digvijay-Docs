"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SORT_LABEL, type DocSort } from "./filter-documents";

type Props = {
  query: string;
  onQueryChange: (q: string) => void;
  sort: DocSort;
  onSortChange: (s: DocSort) => void;
};

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return (
    el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)
  );
}

/** Search + sort controls for the dashboard (E-3). `/` focuses search; Escape clears it. */
export function DashboardToolbar({
  query,
  onQueryChange,
  sort,
  onSortChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.key !== "/" ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        isTypingTarget(e.target)
      )
        return;
      e.preventDefault();
      inputRef.current?.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div
      role="search"
      className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end"
    >
      <div className="flex-1">
        <label
          htmlFor="doc-search"
          className="mb-1.5 block text-xs font-medium text-muted-foreground"
        >
          Search documents
        </label>
        <div className="relative">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            ref={inputRef}
            id="doc-search"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.preventDefault();
                onQueryChange("");
              }
            }}
            placeholder="Search by title or content"
            aria-keyshortcuts="/"
            autoComplete="off"
            className="h-9 pr-9 pl-8 [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Clear search"
              onClick={() => {
                onQueryChange("");
                inputRef.current?.focus();
              }}
              className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
            >
              <XIcon aria-hidden="true" />
            </Button>
          ) : (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-border px-1.5 font-mono text-[10px] text-muted-foreground sm:block"
            >
              /
            </kbd>
          )}
        </div>
      </div>
      <div>
        <label
          htmlFor="doc-sort"
          className="mb-1.5 block text-xs font-medium text-muted-foreground"
        >
          Sort by
        </label>
        <select
          id="doc-sort"
          value={sort}
          onChange={(e) => onSortChange(e.target.value as DocSort)}
          className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-40 dark:bg-input/30"
        >
          {(Object.keys(SORT_LABEL) as DocSort[]).map((s) => (
            <option key={s} value={s}>
              {SORT_LABEL[s]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
