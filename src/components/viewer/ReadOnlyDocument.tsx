"use client";

import type { JSONContent } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import { PROSE_CLASSES } from "@/components/editor/prose-classes";
import { DEFAULT_TITLE } from "@/modules/documents/types";
import { editorExtensions } from "@/modules/editor/extensions";

type Props = {
  title: string;
  content: JSONContent;
  /** Shown above the page, e.g. a version banner or "Shared publicly". */
  banner?: React.ReactNode;
};

/**
 * Read-only rendering of stored document JSON. Uses the same extension list and prose styles as
 * the editor, so a version or public view looks exactly like the document did — and content is
 * rendered through the editor schema, never as raw HTML.
 */
export function ReadOnlyDocument({ title, content, banner }: Props) {
  const editor = useEditor({
    extensions: editorExtensions,
    content,
    editable: false,
    immediatelyRender: false,
    editorProps: { attributes: { class: PROSE_CLASSES, "aria-label": "Document content", "aria-readonly": "true" } },
  });

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      {banner}
      <article className="rounded-xl border bg-card px-6 py-8 shadow-sm sm:px-12 sm:py-12">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight">{title || DEFAULT_TITLE}</h1>
        <EditorContent editor={editor} />
      </article>
    </div>
  );
}
