import { DEFAULT_TITLE } from "@/modules/documents/types";

// Pure helpers kept separate from index.ts (server-only) so they are unit-testable.

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function titleFromFilename(filename: string): string {
  // Browsers may send a path on some platforms; keep only the base name.
  const base = filename.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  const stem = (dot > 0 ? base.slice(0, dot) : base).trim().slice(0, 200).trim();
  return stem || DEFAULT_TITLE;
}
