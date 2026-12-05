import { cn } from "cn";

/** Shared look for every editor-toolbar control (plain buttons and menu triggers alike). */
export function toolbarButtonClass(active = false, extra?: string) {
  return cn(
    "inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-0.5 rounded-md px-1.5 text-muted-foreground transition-colors outline-none",
    "hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
    "disabled:pointer-events-none disabled:opacity-40 data-popup-open:bg-muted data-popup-open:text-foreground",
    active && "bg-secondary text-foreground ring-1 ring-border",
    extra,
  );
}
