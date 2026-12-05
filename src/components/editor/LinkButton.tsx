"use client";

import { useId, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toolbarButtonClass } from "./toolbar-button";

// Mirrors the Link extension's allowed protocols (http/https/mailto, see modules/editor/extensions.ts).
const ALLOWED_URL = /^(https?:\/\/|mailto:)\S+$/i;

/** Insert / edit / remove a link on the current selection. */
export function LinkButton({ editor }: { editor: Editor | null }) {
  const [open, setOpen] = useState(false);
  const [href, setHref] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const errorId = `${inputId}-error`;

  const active = useEditorState({ editor, selector: ({ editor: e }) => e?.isActive("link") ?? false }) ?? false;

  function openDialog() {
    if (!editor) return;
    setHref((editor.getAttributes("link").href as string | undefined) ?? "");
    setError(null);
    setOpen(true);
  }

  function apply(event: React.FormEvent) {
    event.preventDefault();
    if (!editor) return;
    const url = href.trim();
    if (!ALLOWED_URL.test(url)) {
      setError("Enter a link starting with http://, https:// or mailto:");
      return;
    }
    const chain = editor.chain().focus();
    if (editor.state.selection.empty && !editor.isActive("link")) {
      // Nothing selected: insert the URL itself as the link text.
      chain.insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }).run();
    } else {
      chain.extendMarkRange("link").setLink({ href: url }).run();
    }
    setOpen(false);
  }

  function remove() {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run();
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        aria-label={active ? "Edit link" : "Insert link"}
        aria-pressed={active}
        title={active ? "Edit link" : "Insert link"}
        disabled={!editor}
        onMouseDown={(event) => event.preventDefault()}
        onClick={openDialog}
        className={toolbarButtonClass(active)}
      >
        <Link2 className="size-4" aria-hidden />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form onSubmit={apply} className="grid gap-4" noValidate>
            <DialogHeader>
              <DialogTitle>{active ? "Edit link" : "Insert link"}</DialogTitle>
              <DialogDescription>Links can use http://, https:// or mailto:.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor={inputId}>URL</Label>
              <Input
                id={inputId}
                type="url"
                autoFocus
                placeholder="https://example.com"
                value={href}
                onChange={(e) => {
                  setHref(e.target.value);
                  if (error) setError(null);
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
              />
              {error && (
                <p id={errorId} role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
            </div>
            <DialogFooter>
              {active && (
                <Button type="button" variant="outline" onClick={remove}>
                  Remove link
                </Button>
              )}
              <Button type="submit">Apply</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
