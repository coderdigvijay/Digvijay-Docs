"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";

const numberFmt = new Intl.NumberFormat();

/** Live word/character count from the CharacterCount extension; re-renders only when counts change. */
export function WordCount({ editor }: { editor: Editor | null }) {
  const counts = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e ? { words: e.storage.characterCount.words(), chars: e.storage.characterCount.characters() } : null,
    equalityFn: (a, b) => a?.words === b?.words && a?.chars === b?.chars,
  });
  // useEditorState has no snapshot until the first transaction, so a freshly opened document
  // showed no count; fall back to reading the storage directly (found in browser E2E).
  const current =
    counts ??
    (editor ? { words: editor.storage.characterCount.words(), chars: editor.storage.characterCount.characters() } : null);
  if (!current) return null;
  const { words, chars } = current;
  return (
    <span className="tabular-nums">
      {numberFmt.format(words)} {words === 1 ? "word" : "words"} · {numberFmt.format(chars)}{" "}
      {chars === 1 ? "character" : "characters"}
    </span>
  );
}
