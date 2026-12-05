"use client";

import { usePresence } from "@/hooks/usePresence";

const MAX_VISIBLE = 3;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** Overlapping initials of other users currently viewing the document; nothing when alone. */
export function PresenceAvatars({ documentId }: { documentId: string }) {
  const active = usePresence(documentId);
  if (active.length === 0) return null;

  const visible = active.slice(0, MAX_VISIBLE);
  const overflow = active.length - visible.length;
  const label = `Also viewing: ${active.map((u) => u.name).join(", ")}`;

  return (
    <div
      role="group"
      aria-label={label}
      title={label}
      className="flex items-center -space-x-2"
    >
      {visible.map((u) => (
        <span
          key={u.id}
          aria-hidden="true"
          className="inline-flex size-7 items-center justify-center rounded-full border-2 border-background bg-primary text-[11px] font-medium text-primary-foreground"
        >
          {initials(u.name)}
        </span>
      ))}
      {overflow > 0 && (
        <span
          aria-hidden="true"
          className="inline-flex size-7 items-center justify-center rounded-full border-2 border-background bg-muted text-[11px] font-medium text-muted-foreground"
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}
