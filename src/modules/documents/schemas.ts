import { getSchema } from "@tiptap/core";
import { Node as PMNode, type Schema } from "@tiptap/pm/model";
import { z } from "zod";
import { ApiError } from "@/lib/errors";
import { editorExtensions } from "@/modules/editor/extensions";
import { isAllowedAlignment, isAllowedTextStyle } from "@/modules/editor/text-styles";
import { CONTENT_MAX_BYTES, formatMb, TITLE_MAX_LENGTH } from "./types";

export const titleSchema = z
  .string()
  .trim()
  .min(1, "Title is required")
  .max(TITLE_MAX_LENGTH, `Title must be at most ${TITLE_MAX_LENGTH} characters`);

let editorSchema: Schema | undefined;
// Built lazily and once: the same extension list the editor uses, so "valid here" == "loads there".
function getEditorSchema(): Schema {
  editorSchema ??= getSchema(editorExtensions);
  return editorSchema;
}

// Mirrors Tiptap Link's default policy: only these schemes, or scheme-less (relative/anchor) hrefs.
const ALLOWED_LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

export function isSafeHref(href: unknown): boolean {
  if (typeof href !== "string") return false;
  // Browsers ignore ASCII whitespace/control chars inside the scheme ("java\tscript:"), so strip them first.
  const normalized = Array.from(href)
    .filter((ch) => ch.charCodeAt(0) > 0x20 && ch.charCodeAt(0) !== 0x7f)
    .join("")
    .toLowerCase();
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(normalized);
  return scheme === null || ALLOWED_LINK_PROTOCOLS.has(`${scheme[1]}:`);
}

/**
 * True when `content` is a document the editor can load unchanged (SEC-5). An unknown node or
 * mark would make the editor silently load an EMPTY doc, and the next autosave would then wipe
 * the real content - so such content is rejected at the API instead of stored.
 */
export function isValidEditorContent(content: unknown): boolean {
  let node: PMNode;
  try {
    node = PMNode.fromJSON(getEditorSchema(), content as Record<string, unknown>);
    node.check();
  } catch {
    return false;
  }
  let linksSafe = true;
  node.descendants((child) => {
    if ("textAlign" in child.attrs && !isAllowedAlignment(child.attrs.textAlign)) linksSafe = false;
    for (const mark of child.marks) {
      if (mark.type.name === "link" && !isSafeHref(mark.attrs.href)) linksSafe = false;
      // Colour/size end up in a style attribute: only palette values are accepted.
      if (mark.type.name === "textStyle" && !isAllowedTextStyle(mark.attrs)) linksSafe = false;
    }
    return linksSafe;
  });
  return linksSafe;
}

export const tiptapDocSchema = z
  .looseObject({
    type: z.literal("doc", { error: "Content must be a Tiptap document" }),
    content: z.array(z.record(z.string(), z.unknown())).optional(),
  })
  .refine(isValidEditorContent, { message: "Document content is not valid" });

export const createDocumentSchema = z.object({ title: titleSchema.optional() });

export const patchDocumentSchema = z
  .object({
    title: titleSchema.optional(),
    content: tiptapDocSchema.optional(),
    // E-2: the updatedAt the client last saw; when present the write is rejected (409) if stale.
    baseUpdatedAt: z.iso.datetime({ offset: true, error: "baseUpdatedAt must be an ISO date-time" }).optional(),
  })
  .refine((v) => v.title !== undefined || v.content !== undefined, {
    message: "Provide a title or content to update",
  });

export const shareSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
  role: z.enum(["VIEWER", "EDITOR"], { error: "Role must be VIEWER or EDITOR" }),
});

export type TiptapDoc = z.infer<typeof tiptapDocSchema>;
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type PatchDocumentInput = z.infer<typeof patchDocumentSchema>;
export type ShareInput = z.infer<typeof shareSchema>;

/** Size is a 413, not a 400, so it can't live inside the Zod schema. */
export function assertContentSize(content: unknown) {
  if (content === undefined) return;
  const bytes = Buffer.byteLength(JSON.stringify(content), "utf8");
  if (bytes > CONTENT_MAX_BYTES) throw new ApiError("PAYLOAD_TOO_LARGE", `Document is too large (max ${formatMb(CONTENT_MAX_BYTES)})`);
}

export const visibilitySchema = z.object({ isPublic: z.boolean() });
