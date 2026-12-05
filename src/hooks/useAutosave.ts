"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * idle    – nothing changed since load
 * pending – a change is waiting for the debounce timer
 * saving  – a save request is in flight
 * saved   – everything has been persisted
 * error   – the last save failed; `retry()` re-sends the latest unsaved value
 */
export type AutosaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

type AutosaveOptions<T> = {
  /** Persists one value. Must throw/reject on failure. */
  save: (value: T) => Promise<void>;
  /** Debounce delay after the last change (default 1000 ms, per F-4). */
  delayMs?: number;
  onError?: (error: unknown) => void;
};

export type Autosave<T> = {
  status: AutosaveStatus;
  error: unknown;
  /** Epoch ms of the last successful save in this session (null until one lands). */
  savedAt: number | null;
  /** Queue a value; only the latest queued value is sent. */
  schedule: (value: T) => void;
  /**
   * Save any queued value immediately. Resolves once nothing is queued or in flight (or the save
   * failed — check `status`), so callers can safely sequence other writes after it.
   */
  flush: () => Promise<void>;
  /** Drop any queued (or failed) value without saving it, e.g. after replacing the content. */
  cancel: () => void;
  retry: () => void;
};

/**
 * Debounced, last-write-wins autosave. Saves are serialized (never two requests in flight), so
 * an older payload can never overwrite a newer one on the server. Unsaved values are flushed on
 * unmount (client navigation) and on `beforeunload`, where the browser is also asked to confirm.
 */
export function useAutosave<T>({ save, delayMs = 1000, onError }: AutosaveOptions<T>): Autosave<T> {
  const [status, setStatus] = useState<AutosaveStatus>("idle");
  const [error, setError] = useState<unknown>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const saveRef = useRef(save);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    saveRef.current = save;
    onErrorRef.current = onError;
  });

  // Wrapped in an object so `undefined`/`null` are still valid values to save.
  const pendingRef = useRef<{ value: T } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  const runRef = useRef<Promise<void> | null>(null);
  const mountedRef = useRef(false);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const run = useCallback(async () => {
    while (pendingRef.current) {
      const { value } = pendingRef.current;
      pendingRef.current = null;
      inFlightRef.current = true;
      if (mountedRef.current) setStatus("saving");
      try {
        await saveRef.current(value);
      } catch (err) {
        inFlightRef.current = false;
        // Keep the failed value for retry unless a newer edit already superseded it.
        if (!pendingRef.current) pendingRef.current = { value };
        if (mountedRef.current) {
          setStatus("error");
          setError(err);
        }
        onErrorRef.current?.(err);
        return;
      }
      inFlightRef.current = false;
    }
    if (mountedRef.current) {
      setStatus("saved");
      setError(null);
      setSavedAt(Date.now());
    }
  }, []);

  const flush = useCallback(() => {
    clearTimer();
    // The running loop picks up anything queued while it is in flight, so awaiting it covers both.
    if (!runRef.current) {
      runRef.current = run().finally(() => {
        runRef.current = null;
      });
    }
    return runRef.current;
  }, [run]);

  const cancel = useCallback(() => {
    clearTimer();
    pendingRef.current = null;
    // An in-flight save still finishes and will set "saved"; otherwise nothing is unsaved now.
    if (mountedRef.current && !inFlightRef.current) {
      setStatus("idle");
      setError(null);
    }
  }, []);

  const schedule = useCallback(
    (value: T) => {
      pendingRef.current = { value };
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => void flush(), delayMs);
      if (!inFlightRef.current) setStatus("pending");
    },
    [delayMs, flush],
  );

  const retry = useCallback(() => void flush(), [flush]);

  useEffect(() => {
    mountedRef.current = true;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!pendingRef.current && !inFlightRef.current) return;
      void flush();
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      mountedRef.current = false;
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (pendingRef.current) void flush();
    };
  }, [flush]);

  return { status, error, savedAt, schedule, flush, cancel, retry };
}
