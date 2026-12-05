import StarterKit from "@tiptap/starter-kit";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TEXT_ALIGNMENTS } from "./text-styles";

// Single source of truth for the document schema: the client editor (useEditor) and the server
// import (generateJSON) MUST use the same list, or imported content loses nodes/marks.
// Tiptap v3 StarterKit already includes Underline (and Link) — do not add them again.
export const editorExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2] },
    // SEC-7: the default click handler calls window.open(href) without noopener, letting a link
    // planted in a shared doc rewrite this tab (reverse tabnabbing). Links open via normal
    // anchor navigation instead, and only http(s)/mailto schemes are allowed.
    link: {
      openOnClick: false,
      protocols: ["http", "https", "mailto"],
      HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
    },
  }),
  // Text colour and size (palette-limited; see ./text-styles.ts and the server validation).
  TextStyle,
  Color,
  FontSize,
  // Single-colour highlight: stores no attributes, so nothing user-controlled reaches `style`.
  Highlight.configure({ multicolor: false }),
  TextAlign.configure({ types: ["heading", "paragraph"], alignments: [...TEXT_ALIGNMENTS], defaultAlignment: null }),
  TaskList,
  TaskItem.configure({ nested: true }),
];
