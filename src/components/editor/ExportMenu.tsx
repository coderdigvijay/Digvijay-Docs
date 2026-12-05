"use client";

import type { Editor } from "@tiptap/core";
import { ChevronDown, Download, FileText, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { downloadTextFile, editorToMarkdown, toSafeFilename } from "./export-document";

type Props = { editor: Editor | null; title: string };

/** Export menu (F-7): Markdown download and browser print. Read-only, so available to every role. */
export function ExportMenu({ editor, title }: Props) {
  function downloadMarkdown() {
    if (!editor) return;
    try {
      downloadTextFile(toSafeFilename(title, "md"), editorToMarkdown(editor, title), "text/markdown");
    } catch {
      toast.error("Couldn't export this document as Markdown.");
    }
  }

  function print() {
    // Let the menu finish closing so its popup isn't captured in the print snapshot.
    setTimeout(() => window.print(), 50);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button size="sm" variant="ghost" aria-label="Export document" />}
        disabled={!editor}
      >
        <Download aria-hidden />
        <span className="hidden sm:inline">Export</span>
        <ChevronDown className="hidden sm:block" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={downloadMarkdown}>
          <FileText aria-hidden />
          Download as Markdown (.md)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={print}>
          <Printer aria-hidden />
          Print / Save as PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
