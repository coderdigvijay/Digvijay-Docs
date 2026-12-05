"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import {
  Bold,
  Code,
  Highlighter,
  ListChecks,
  Minus,
  RemoveFormatting,
  SquareCode,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { AlignMenu } from "./AlignMenu";
import { ColorMenu } from "./ColorMenu";
import { FontSizeMenu } from "./FontSizeMenu";
import { LinkButton } from "./LinkButton";
import { toolbarButtonClass } from "./toolbar-button";

type ToolbarItem = {
  key: string;
  label: string;
  shortcut?: string;
  icon: LucideIcon;
  run: (editor: Editor) => void;
  /** Toggle buttons expose aria-pressed; undo/redo are plain actions. */
  isActive?: (editor: Editor) => boolean;
  canRun?: (editor: Editor) => boolean;
};

const LEADING_GROUPS: ToolbarItem[][] = [
  [
    {
      key: "undo",
      label: "Undo",
      shortcut: "Ctrl+Z",
      icon: Undo2,
      run: (e) => e.chain().focus().undo().run(),
      canRun: (e) => e.can().undo(),
    },
    {
      key: "redo",
      label: "Redo",
      shortcut: "Ctrl+Shift+Z",
      icon: Redo2,
      run: (e) => e.chain().focus().redo().run(),
      canRun: (e) => e.can().redo(),
    },
  ],
  [
    {
      key: "h1",
      label: "Heading 1",
      shortcut: "Ctrl+Alt+1",
      icon: Heading1,
      run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run(),
      isActive: (e) => e.isActive("heading", { level: 1 }),
    },
    {
      key: "h2",
      label: "Heading 2",
      shortcut: "Ctrl+Alt+2",
      icon: Heading2,
      run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
      isActive: (e) => e.isActive("heading", { level: 2 }),
    },
  ],
  [
    {
      key: "bold",
      label: "Bold",
      shortcut: "Ctrl+B",
      icon: Bold,
      run: (e) => e.chain().focus().toggleBold().run(),
      isActive: (e) => e.isActive("bold"),
    },
    {
      key: "italic",
      label: "Italic",
      shortcut: "Ctrl+I",
      icon: Italic,
      run: (e) => e.chain().focus().toggleItalic().run(),
      isActive: (e) => e.isActive("italic"),
    },
    {
      key: "underline",
      label: "Underline",
      shortcut: "Ctrl+U",
      icon: Underline,
      run: (e) => e.chain().focus().toggleUnderline().run(),
      isActive: (e) => e.isActive("underline"),
    },
    {
      key: "strike",
      label: "Strikethrough",
      shortcut: "Ctrl+Shift+S",
      icon: Strikethrough,
      run: (e) => e.chain().focus().toggleStrike().run(),
      isActive: (e) => e.isActive("strike"),
    },
    {
      key: "code",
      label: "Inline code",
      shortcut: "Ctrl+E",
      icon: Code,
      run: (e) => e.chain().focus().toggleCode().run(),
      isActive: (e) => e.isActive("code"),
    },
  ],
];

// Rendered after the size/colour menus so the "text style" controls sit together.
const HIGHLIGHT: ToolbarItem = {
  key: "highlight",
  label: "Highlight",
  shortcut: "Ctrl+Shift+H",
  icon: Highlighter,
  run: (e) => e.chain().focus().toggleHighlight().run(),
  isActive: (e) => e.isActive("highlight"),
};

// Lists (first four) then insertable blocks.
const BLOCK_ITEMS: ToolbarItem[] = [
  {
    key: "bullet",
    label: "Bulleted list",
    shortcut: "Ctrl+Shift+8",
    icon: List,
    run: (e) => e.chain().focus().toggleBulletList().run(),
    isActive: (e) => e.isActive("bulletList"),
  },
  {
    key: "ordered",
    label: "Numbered list",
    shortcut: "Ctrl+Shift+7",
    icon: ListOrdered,
    run: (e) => e.chain().focus().toggleOrderedList().run(),
    isActive: (e) => e.isActive("orderedList"),
  },
  {
    key: "blockquote",
    label: "Quote",
    shortcut: "Ctrl+Shift+B",
    icon: Quote,
    run: (e) => e.chain().focus().toggleBlockquote().run(),
    isActive: (e) => e.isActive("blockquote"),
  },
  {
    key: "taskList",
    label: "Checklist",
    shortcut: "Ctrl+Shift+9",
    icon: ListChecks,
    run: (e) => e.chain().focus().toggleTaskList().run(),
    isActive: (e) => e.isActive("taskList"),
  },
  {
    key: "codeBlock",
    label: "Code block",
    shortcut: "Ctrl+Alt+C",
    icon: SquareCode,
    run: (e) => e.chain().focus().toggleCodeBlock().run(),
    isActive: (e) => e.isActive("codeBlock"),
  },
  {
    key: "divider",
    label: "Divider",
    icon: Minus,
    run: (e) => e.chain().focus().setHorizontalRule().run(),
  },
];

const CLEAR: ToolbarItem = {
  key: "clear",
  label: "Clear formatting",
  icon: RemoveFormatting,
  run: (e) => e.chain().focus().unsetAllMarks().clearNodes().run(),
};

const GROUP_LABELS = ["History", "Headings", "Inline formatting"];

const ALL_ITEMS = [...LEADING_GROUPS.flat(), HIGHLIGHT, ...BLOCK_ITEMS, CLEAR];

export function EditorToolbar({ editor }: { editor: Editor | null }) {
  // Re-render only when an active/enabled flag actually changes (selection moves, marks toggle).
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const flags: Record<string, { active: boolean; enabled: boolean }> = {};
      for (const item of ALL_ITEMS) {
        flags[item.key] = {
          active: e ? (item.isActive?.(e) ?? false) : false,
          enabled: e ? (item.canRun?.(e) ?? true) : false,
        };
      }
      return flags;
    },
    equalityFn: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });

  function renderItem(item: ToolbarItem) {
    const flags = state?.[item.key];
    const Icon = item.icon;
    const toggle = item.isActive !== undefined;
    return (
      <button
        key={item.key}
        type="button"
        aria-label={item.label}
        aria-keyshortcuts={item.shortcut?.replaceAll("Ctrl", "Control")}
        aria-pressed={toggle ? (flags?.active ?? false) : undefined}
        title={item.shortcut ? `${item.label} (${item.shortcut})` : item.label}
        disabled={!editor || !(flags?.enabled ?? false)}
        // Keep the text selection: a mousedown on the button would otherwise blur the editor.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => editor && item.run(editor)}
        className={toolbarButtonClass(flags?.active)}
      >
        <Icon className="size-4" aria-hidden />
      </button>
    );
  }

  const groups: { label: string; content: React.ReactNode }[] = [
    ...LEADING_GROUPS.map((group, i) => ({
      label: GROUP_LABELS[i],
      content: group.map(renderItem),
    })),
    {
      label: "Text style",
      content: (
        <>
          <FontSizeMenu editor={editor} />
          <ColorMenu editor={editor} />
          {renderItem(HIGHLIGHT)}
        </>
      ),
    },
    { label: "Alignment", content: <AlignMenu editor={editor} /> },
    { label: "Lists", content: BLOCK_ITEMS.slice(0, 4).map(renderItem) },
    {
      label: "Insert",
      content: (
        <>
          {BLOCK_ITEMS.slice(4).map(renderItem)}
          <LinkButton editor={editor} />
        </>
      ),
    },
    { label: "Clear", content: renderItem(CLEAR) },
  ];

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      // Wraps on narrow screens instead of overflowing; groups never split internally.
      className="flex max-w-full flex-wrap items-center gap-y-1 rounded-lg border bg-background/95 p-1 shadow-xs backdrop-blur supports-[backdrop-filter]:bg-background/80"
    >
      {groups.map((group, i) => (
        <div
          key={group.label}
          role="group"
          aria-label={group.label}
          className="flex items-center gap-0.5"
        >
          {i > 0 && <span className="mx-1 h-5 w-px bg-border" aria-hidden />}
          {group.content}
        </div>
      ))}
    </div>
  );
}
