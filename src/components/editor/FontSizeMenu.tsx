"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FONT_SIZES } from "@/modules/editor/text-styles";
import { toolbarButtonClass } from "./toolbar-button";

const NORMAL = FONT_SIZES.find((s) => s.value === null)!.label;

/** Font size picker. Only palette sizes are offered — the server rejects anything else. */
export function FontSizeMenu({ editor }: { editor: Editor | null }) {
  const current = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const size = e?.getAttributes("textStyle").fontSize as string | undefined;
      return FONT_SIZES.find((s) => s.value === (size ?? null))?.label ?? NORMAL;
    },
  });
  const label = current ?? NORMAL;

  function apply(next: string) {
    if (!editor) return;
    const size = FONT_SIZES.find((s) => s.label === next);
    if (!size) return;
    const chain = editor.chain().focus();
    (size.value ? chain.setFontSize(size.value) : chain.unsetFontSize()).run();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={!editor}
        aria-label={`Font size: ${label}`}
        title="Font size"
        className={toolbarButtonClass(false, "w-[5.5rem] justify-between pl-2 text-sm")}
      >
        <span className="truncate">{label}</span>
        <ChevronDown className="size-3.5 shrink-0" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-40">
        <DropdownMenuRadioGroup value={label} onValueChange={(v) => apply(String(v))}>
          <DropdownMenuLabel>Font size</DropdownMenuLabel>
          {FONT_SIZES.map((s) => (
            <DropdownMenuRadioItem key={s.label} value={s.label}>
              <span style={{ fontSize: s.value ?? undefined }} className="leading-tight">
                {s.label}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
