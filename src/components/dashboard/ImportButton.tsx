"use client";

import { UploadIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiFetch, errorMessage } from "@/lib/api-client";
import {
  formatMb,
  IMPORT_ACCEPT,
  IMPORT_MAX_BYTES,
  IMPORT_TYPES_LABEL,
  type DocFull,
} from "@/modules/documents/types";
import { validateImportFile } from "./import-validation";

export function ImportButton() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function onFileChosen(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Reset so choosing the same file again still fires `change`.
    e.target.value = "";
    if (!file) return;

    const problem = validateImportFile(file);
    if (problem) {
      toast.error(problem);
      return;
    }

    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    try {
      const doc = await apiFetch<DocFull>("/api/documents/import", {
        method: "POST",
        body,
      });
      toast.success(`Imported “${doc.title}”`);
      router.push(`/documents/${doc.id}`);
    } catch (err) {
      setUploading(false);
      toast.error(errorMessage(err, "Import failed. Please try again."));
    }
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <input
        ref={inputRef}
        type="file"
        accept={IMPORT_ACCEPT.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={onFileChosen}
      />
      <Button
        variant="outline"
        size="lg"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        aria-describedby="import-hint"
      >
        <UploadIcon strokeWidth={1.75} aria-hidden="true" />
        {uploading ? "Importing…" : "Import file"}
      </Button>
      <p id="import-hint" className="text-xs text-muted-foreground">
        Supported: {IMPORT_TYPES_LABEL} (max {formatMb(IMPORT_MAX_BYTES)})
      </p>
    </div>
  );
}
