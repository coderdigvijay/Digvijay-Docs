"use client";

import { useId, useState } from "react";
import { Copy, Globe, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { errorMessage } from "@/lib/api-client";
import { publicPath, type Visibility } from "@/modules/documents/types";
import { setVisibility } from "./public-link-api";

const PRIVATE: Visibility = { isPublic: false, publicToken: null };

/**
 * "General access" section of the share dialog (E-5). Owners toggle the public link; everyone else
 * only sees whether the doc is public. `visibility` may be undefined until the backend sends it —
 * treated as private.
 */
export function GeneralAccess({
  docId,
  canManage,
  visibility = PRIVATE,
  onChange,
}: {
  docId: string;
  canManage: boolean;
  visibility?: Visibility;
  onChange: (next: Visibility) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const switchId = useId();
  const linkId = useId();
  const helpId = useId();

  if (!canManage) {
    if (!visibility.isPublic) return null;
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Globe className="size-4" aria-hidden /> Anyone with the link can view
      </p>
    );
  }

  const link =
    visibility.isPublic && visibility.publicToken && typeof window !== "undefined"
      ? window.location.origin + publicPath(visibility.publicToken)
      : null;

  async function handleToggle(isPublic: boolean) {
    setBusy(true);
    setError(null);
    try {
      const next = await setVisibility(docId, isPublic);
      onChange(next);
      toast.success(next.isPublic ? "Link sharing turned on." : "Link sharing turned off. Old links no longer work.");
    } catch (err) {
      setError(errorMessage(err, "Couldn't change link sharing."));
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copied");
    } catch {
      // Clipboard can be blocked (permissions/insecure context); the input stays selectable.
      toast.error("Couldn't copy. Select the link and copy it manually.");
    }
  }

  return (
    <section aria-labelledby={`${switchId}-heading`} className="grid gap-2 rounded-lg border p-3">
      <h3 id={`${switchId}-heading`} className="text-sm font-medium">
        General access
      </h3>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={switchId} className="flex min-w-0 items-center gap-2 text-sm">
          {visibility.isPublic ? (
            <Globe className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          ) : (
            <Lock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          )}
          <span>
            {visibility.isPublic ? "Anyone with the link can view" : "Restricted — only people added below"}
          </span>
        </label>
        <div className="flex items-center gap-2">
          {busy && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden />}
          <Switch
            id={switchId}
            checked={visibility.isPublic}
            disabled={busy}
            onCheckedChange={(checked) => void handleToggle(checked)}
            aria-label="Anyone with the link can view"
            aria-describedby={visibility.isPublic ? helpId : undefined}
          />
        </div>
      </div>

      {link && (
        <>
          <div className="flex gap-2">
            <label htmlFor={linkId} className="sr-only">
              Public link
            </label>
            <Input
              id={linkId}
              readOnly
              value={link}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 text-xs"
            />
            <Button type="button" size="sm" variant="outline" onClick={() => void handleCopy()}>
              <Copy aria-hidden /> Copy link
            </Button>
          </div>
          <p id={helpId} className="text-xs text-muted-foreground">
            Anyone with the link can view without signing in. Only people you add as Editor can edit.
          </p>
        </>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
