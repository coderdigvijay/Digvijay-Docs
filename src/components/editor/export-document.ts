// Client-side export helpers (F-7). Kept out of components so they stay render-only.
import type { Editor } from "@tiptap/core";
import TurndownService from "turndown";
import { DEFAULT_TITLE } from "@/modules/documents/types";

const FILENAME_MAX = 100;

/** Strips characters that are illegal in Windows/macOS/Linux file names; never returns "". */
export function toSafeFilename(title: string, extension: string) {
  const base = title
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    // Windows rejects names ending in a dot or space.
    .replace(/[. ]+$/, "")
    .slice(0, FILENAME_MAX);
  return `${base || DEFAULT_TITLE}.${extension}`;
}

let turndown: TurndownService | null = null;

function getTurndown() {
  turndown ??= new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "_",
  });
  // Tiptap wraps every list item in <p>; turndown's defaults would emit loose lists with
  // 3-space markers and trailing whitespace. These two rules produce tight "- item" lists.
  turndown.addRule("listParagraph", {
    filter: (node) => node.nodeName === "P" && node.parentNode?.nodeName === "LI",
    replacement: (content) => `\n${content}\n`,
  });
  turndown.addRule("listItem", {
    filter: "li",
    replacement(content, node, options) {
      const parent = node.parentNode as HTMLElement | null;
      let prefix = `${options.bulletListMarker} `;
      if (parent?.nodeName === "OL") {
        const start = Number(parent.getAttribute("start") ?? 1);
        prefix = `${start + Array.prototype.indexOf.call(parent.children, node)}. `;
      }
      const body = content
        .replace(/^\n+/, "")
        .replace(/\n+$/, "")
        .replace(/\n/g, `\n${" ".repeat(prefix.length)}`);
      return `${prefix}${body}${node.nextSibling ? "\n" : ""}`;
    },
  });
  return turndown;
}

/** Converts the editor document to Markdown, adding `# title` unless the doc already opens with it. */
export function editorToMarkdown(editor: Editor, title: string) {
  const body = getTurndown().turndown(editor.getHTML()).trim();
  const first = editor.state.doc.firstChild;
  const startsWithTitle =
    first?.type.name === "heading" && first.attrs.level === 1 && first.textContent.trim() === title.trim();
  if (startsWithTitle || !title.trim()) return `${body}\n`;
  return `# ${title.trim()}\n\n${body}\n`;
}

export function downloadTextFile(filename: string, text: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${mimeType};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoke on the next tick: some browsers start the download asynchronously.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
