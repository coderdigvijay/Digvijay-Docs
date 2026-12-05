"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { DocSummary } from "@/modules/documents/types";

type Props = {
  doc: DocSummary | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: (id: string) => void;
};

export function DeleteDocumentDialog({ doc, onOpenChange, onDeleted }: Props) {
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!doc) return;
    setDeleting(true);
    try {
      await apiFetch<void>(`/api/documents/${doc.id}`, { method: "DELETE" });
      toast.success(`Deleted “${doc.title}”`);
      onDeleted(doc.id);
      onOpenChange(false);
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't delete the document."));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog
      open={doc !== null}
      onOpenChange={(open) => !deleting && onOpenChange(open)}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Delete this document?</DialogTitle>
          <DialogDescription>
            “{doc?.title}” will be permanently deleted for you and everyone it
            is shared with. This can’t be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose
            render={<Button variant="outline" disabled={deleting} />}
          >
            Cancel
          </DialogClose>
          <Button
            onClick={confirmDelete}
            disabled={deleting}
            // Destructive = danger fill; primary-foreground gives the right on-color in both themes.
            className="bg-destructive text-primary-foreground hover:bg-destructive/90"
          >
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
