"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { AlignCenter, AlignLeft, AlignRight, ChevronDown, type LucideIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TEXT_ALIGNMENTS } from "@/modules/editor/text-styles";
import { toolbarButtonClass } from "./toolbar-button";

type Align = (typeof TEXT_ALIGNMENTS)[number];

const META: Record<Align, { label: string; icon: LucideIcon; shortcut: string }> = {
  left: { label: "Align left", icon: AlignLeft, shortcut: "Ctrl+Shift+L" },
  center: { label: "Align center", icon: AlignCenter, shortcut: "Ctrl+Shift+E" },
  right: { label: "Align right", icon: AlignRight, shortcut: "Ctrl+Shift+R" },
};

/** Paragraph/heading alignment (allow-listed on the server via TEXT_ALIGNMENTS). */
export function AlignMenu({ editor }: { editor: Editor | null }) {
  const current = useEditorState({
    editor,
    selector: ({ editor: e }): Align =>
      TEXT_ALIGNMENTS.find((a) => a !== "left" && e?.isActive({ textAlign: a })) ?? "left",
  });
  const align = current ?? "left";
  const Icon = META[align].icon;

  function apply(next: string) {
    if (!editor) return;
    const chain = editor.chain().focus();
    // Left is the default, so store no attribute rather than an explicit "left".
    (next === "left" ? chain.unsetTextAlign() : chain.setTextAlign(next)).run();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={!editor}
        aria-label={`Text alignment: ${align}`}
        title="Text alignment"
        className={toolbarButtonClass(align !== "left")}
      >
        <Icon className="size-4" aria-hidden />
        <ChevronDown className="size-3.5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-52">
        <DropdownMenuRadioGroup value={align} onValueChange={(v) => apply(String(v))}>
          <DropdownMenuLabel>Alignment</DropdownMenuLabel>
          {TEXT_ALIGNMENTS.map((a) => {
            const ItemIcon = META[a].icon;
            return (
              <DropdownMenuRadioItem key={a} value={a}>
                <ItemIcon aria-hidden />
                {META[a].label}
                <DropdownMenuShortcut className="mr-4">{META[a].shortcut}</DropdownMenuShortcut>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
