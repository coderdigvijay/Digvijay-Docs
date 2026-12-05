"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api-client";
import { DEFAULT_TITLE, TITLE_MAX_LENGTH } from "@/modules/documents/types";

type Props = {
  /** Persists the title (the parent adds conflict detection); must reject on failure. */
  saveTitle: (title: string) => Promise<void>;
  initialTitle: string;
  readOnly: boolean;
  onSaved?: (title: string) => void;
};

/** Inline document title: saves on blur or Enter, Escape reverts. Empty titles are rejected (F-3). */
export function TitleInput({ saveTitle, initialTitle, readOnly, onSaved }: Props) {
  const [value, setValue] = useState(initialTitle);
  const savedRef = useRef(initialTitle);

  if (readOnly) {
    return <h1 className="truncate px-2 text-lg font-semibold">{initialTitle}</h1>;
  }

  async function commit() {
    const next = value.trim();
    const previous = savedRef.current;
    if (next === previous) {
      setValue(previous);
      return;
    }
    if (!next) {
      setValue(previous);
      toast.error("Title can't be empty — restored the previous title.");
      return;
    }
    setValue(next);
    savedRef.current = next;
    try {
      await saveTitle(next);
      onSaved?.(next);
    } catch (err) {
      savedRef.current = previous;
      setValue(previous);
      toast.error(errorMessage(err, "Couldn't rename the document."));
    }
  }

  return (
    <input
      aria-label="Document title"
      value={value}
      maxLength={TITLE_MAX_LENGTH}
      placeholder={DEFAULT_TITLE}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => void commit()}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          setValue(savedRef.current);
          // Blur after the reverted value is applied, so commit() sees no change.
          const input = e.currentTarget;
          requestAnimationFrame(() => input.blur());
        }
      }}
      className="w-full min-w-0 truncate rounded-md border border-transparent bg-transparent px-2 py-1 text-lg font-semibold outline-none transition-colors hover:border-border focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
    />
  );
}
