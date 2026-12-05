"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AutosaveStatus } from "@/hooks/useAutosave";

type Props = { status: AutosaveStatus; savedAt: number | null; onRetry: () => void };

const TICK_MS = 30_000;

function relativeTime(savedAt: number, now: number) {
  // `now` only ticks every 30 s, so it can lag behind a fresh save; clamp instead of going negative.
  const minutes = Math.floor(Math.max(0, now - savedAt) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  return new Date(savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

/** Re-renders every 30 s so "Saved · 2 min ago" stays current without a per-second timer. */
function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function SaveStatus({ status, savedAt, onRetry }: Props) {
  const now = useNow(TICK_MS);
  // A save that just landed must read "just now" even if the last tick predates it.
  const effectiveNow = savedAt !== null ? Math.max(now, savedAt) : now;

  return (
    <div className="flex min-w-24 items-center gap-1.5 text-sm whitespace-nowrap text-muted-foreground" aria-live="polite">
      {(status === "pending" || status === "saving") && (
        <>
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
          <span>Saving…</span>
        </>
      )}
      {status === "saved" && (
        <>
          <Check className="size-3.5" aria-hidden />
          <span title={savedAt ? new Date(savedAt).toLocaleString() : undefined}>
            Saved{savedAt !== null && ` · ${relativeTime(savedAt, effectiveNow)}`}
          </span>
        </>
      )}
      {status === "error" && (
        <>
          <AlertCircle className="size-3.5 text-destructive" aria-hidden />
          <span className="text-destructive">Couldn&apos;t save</span>
          <Button variant="link" size="xs" className="h-auto px-1" onClick={onRetry}>
            Retry
          </Button>
        </>
      )}
    </div>
  );
}
