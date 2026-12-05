"use client";

import { PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { DocFull } from "@/modules/documents/types";

export function NewDocumentButton({
  variant = "default",
}: {
  variant?: "default" | "outline";
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);

  async function create() {
    setCreating(true);
    try {
      // No title: the server applies the "Untitled document" default (F-3).
      const doc = await apiFetch<DocFull>("/api/documents", {
        method: "POST",
        body: JSON.stringify({}),
      });
      router.push(`/documents/${doc.id}`);
    } catch (err) {
      setCreating(false);
      toast.error(errorMessage(err, "Couldn't create a document."));
    }
  }

  return (
    <Button size="lg" variant={variant} onClick={create} disabled={creating}>
      <PlusIcon strokeWidth={1.75} aria-hidden="true" />
      {creating ? "Creating…" : "New document"}
    </Button>
  );
}
