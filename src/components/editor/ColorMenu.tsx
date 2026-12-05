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
import { TEXT_COLORS } from "@/modules/editor/text-styles";
import { toolbarButtonClass } from "./toolbar-button";

const DEFAULT = TEXT_COLORS.find((c) => c.value === null)!.label;

/** Text colour picker. Only palette colours are offered — the server rejects anything else. */
export function ColorMenu({ editor }: { editor: Editor | null }) {
  const current = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const color = (e?.getAttributes("textStyle").color as string | undefined)?.toLowerCase();
      return TEXT_COLORS.find((c) => c.value === (color ?? null)) ?? TEXT_COLORS[0];
    },
  });
  const active = current ?? TEXT_COLORS[0];

  function apply(next: string) {
    if (!editor) return;
    const color = TEXT_COLORS.find((c) => c.label === next);
    if (!color) return;
    const chain = editor.chain().focus();
    (color.value ? chain.setColor(color.value) : chain.unsetColor()).run();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={!editor}
        aria-label={`Text colour: ${active.label}`}
        title="Text colour"
        className={toolbarButtonClass(false)}
      >
        <span className="flex flex-col items-center leading-none" aria-hidden>
          <span className="text-sm font-semibold">A</span>
          {/* Underline shows the current colour; "Default" uses the text colour token. */}
          <span
            className="mt-0.5 h-[3px] w-4 rounded-full bg-foreground"
            style={active.value ? { backgroundColor: active.value } : undefined}
          />
        </span>
        <ChevronDown className="size-3.5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-44">
        <DropdownMenuRadioGroup value={active.label} onValueChange={(v) => apply(String(v))}>
          <DropdownMenuLabel>Text colour</DropdownMenuLabel>
          {TEXT_COLORS.map((c) => (
            <DropdownMenuRadioItem key={c.label} value={c.label}>
              <span
                aria-hidden
                className="size-4 rounded-full bg-foreground ring-1 ring-border"
                style={c.value ? { backgroundColor: c.value } : undefined}
              />
              {c.label === DEFAULT ? "Default" : c.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
