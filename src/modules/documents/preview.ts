import type { JSONContent } from "@tiptap/core";
import { PREVIEW_MAX_CHARS } from "./types";

function collectText(node: JSONContent, out: string[]): void {
  if (typeof node.text === "string") out.push(node.text);
  // Hard breaks and block boundaries become spaces so words from adjacent lines don't merge.
  if (node.type === "hardBreak") out.push(" ");
  for (const child of node.content ?? []) {
    collectText(child, out);
    if (child.content) out.push(" ");
  }
}

/** Plain-text preview of Tiptap JSON for the dashboard (E-3). Pure: tolerates malformed input. */
export function extractPreview(content: unknown, maxChars: number = PREVIEW_MAX_CHARS): string {
  if (!content || typeof content !== "object") return "";
  const parts: string[] = [];
  collectText(content as JSONContent, parts);
  return Array.from(parts.join("").replace(/\s+/g, " ").trim()).slice(0, maxChars).join("").trimEnd();
}
