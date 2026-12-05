import "server-only";
import type { JSONContent } from "@tiptap/core";
import { generateJSON } from "@tiptap/html/server";
import mammoth from "mammoth";
import { assertDocxWithinLimits } from "./docx-guard";
import { marked } from "marked";
import { ApiError } from "@/lib/errors";
import { editorExtensions } from "@/modules/editor/extensions";
import { sanitizeTextStyles } from "@/modules/editor/text-styles";
import { formatMb, IMPORT_ACCEPT, IMPORT_MAX_BYTES, IMPORT_MAX_HTML_CHARS, IMPORT_TYPES_LABEL } from "@/modules/documents/types";
import { escapeHtml, titleFromFilename } from "./text";

type ImportExt = (typeof IMPORT_ACCEPT)[number];

function extensionOf(filename: string): ImportExt | null {
  const dot = filename.lastIndexOf(".");
  const ext = dot >= 0 ? filename.slice(dot).toLowerCase() : "";
  return (IMPORT_ACCEPT as readonly string[]).includes(ext) ? (ext as ImportExt) : null;
}

// Each blank-line-separated block becomes a paragraph; single newlines become hard breaks.
function txtToHtml(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    // Editors end files with a newline; it shouldn't become a trailing hard break.
    .replace(/^\n+|\n+$/g, "")
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

async function toHtml(ext: ImportExt, buffer: Buffer): Promise<string> {
  if (ext === ".docx") {
    // mammoth inflates the whole archive in memory; refuse zip bombs before it gets the chance.
    await assertDocxWithinLimits(buffer);
    return (await mammoth.convertToHtml({ buffer })).value;
  }
  const text = new TextDecoder("utf-8").decode(buffer);
  if (ext === ".md") return marked.parse(text, { async: false });
  return txtToHtml(text);
}

/**
 * Converts an uploaded file into a title + Tiptap doc built with the editor's own extensions,
 * so anything the editor can't represent is dropped rather than stored.
 */
export async function importFile(file: File): Promise<{ title: string; content: JSONContent }> {
  const ext = extensionOf(file.name);
  if (!ext) throw new ApiError("UNSUPPORTED_MEDIA_TYPE", `Only ${IMPORT_TYPES_LABEL} are supported`);
  if (file.size > IMPORT_MAX_BYTES) throw new ApiError("PAYLOAD_TOO_LARGE", `File is too large (max ${formatMb(IMPORT_MAX_BYTES)})`);

  let content: JSONContent;
  try {
    const html = await toHtml(ext, Buffer.from(await file.arrayBuffer()));
    if (html.length > IMPORT_MAX_HTML_CHARS) throw new ApiError("PAYLOAD_TOO_LARGE", "File content is too large to import");
    content = sanitizeTextStyles(generateJSON(html, editorExtensions) as JSONContent);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError("VALIDATION_ERROR", "Could not read that file. Is it a valid document?");
  }
  return { title: titleFromFilename(file.name), content };
}
