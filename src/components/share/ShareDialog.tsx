"use client";

import { useCallback, useState, type FormEvent } from "react";
import { Loader2, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorMessage } from "@/lib/api-client";
import { ROLE_LABEL, type ShareList, type ShareRole } from "@/modules/documents/types";
import { getShares, removeShare, upsertShare } from "@/components/editor/document-api";
import { GeneralAccess } from "./GeneralAccess";

const ROLE_ITEMS: { value: ShareRole; label: string }[] = [
  { value: "VIEWER", label: "Viewer" },
  { value: "EDITOR", label: "Editor" },
];


function RoleSelect({
  value,
  onChange,
  disabled,
  label,
}: {
  value: ShareRole;
  onChange: (role: ShareRole) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <Select
      items={ROLE_ITEMS}
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (next) onChange(next as ShareRole);
      }}
    >
      <SelectTrigger size="sm" aria-label={label} className="w-24">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLE_ITEMS.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Person({ name, email }: { name: string; email: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium uppercase"
      >
        {name.slice(0, 1)}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="truncate text-xs text-muted-foreground">{email}</p>
      </div>
    </div>
  );
}

/**
 * Share dialog (F-6). Owners can add people, change roles and remove access; everyone else gets a
 * read-only "who has access" view. General access (E-5) toggles the public view-only link. The server enforces ownership regardless (PUT/DELETE → 403).
 */
export function ShareDialog({ docId, canManage }: { docId: string; canManage: boolean }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<ShareList | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("VIEWER");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setList(await getShares(docId));
    } catch (err) {
      setLoadError(errorMessage(err, "Couldn't load who has access."));
    }
  }, [docId]);

  // Fetch on open (event-driven, not an effect) so the list is fresh every time the dialog shows.
  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      void load();
    } else {
      setFormError(null);
      setListError(null);
    }
  }

  async function handleShare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setFormError("Enter an email address.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const entry = await upsertShare(docId, trimmed, role);
      setList((prev) =>
        prev ? { ...prev, shares: [...prev.shares.filter((s) => s.user.id !== entry.user.id), entry] } : prev,
      );
      setEmail("");
      toast.success(`Shared with ${entry.user.name} as ${entry.role === "EDITOR" ? "editor" : "viewer"}.`);
    } catch (err) {
      setFormError(errorMessage(err, "Couldn't share the document."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(userId: string, userEmail: string, nextRole: ShareRole) {
    setBusyUserId(userId);
    setListError(null);
    try {
      const entry = await upsertShare(docId, userEmail, nextRole);
      setList((prev) =>
        prev ? { ...prev, shares: prev.shares.map((s) => (s.user.id === userId ? entry : s)) } : prev,
      );
    } catch (err) {
      setListError(errorMessage(err, "Couldn't change the role."));
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleRemove(userId: string, name: string) {
    setBusyUserId(userId);
    setListError(null);
    try {
      await removeShare(docId, userId);
      setList((prev) => (prev ? { ...prev, shares: prev.shares.filter((s) => s.user.id !== userId) } : prev));
      toast.success(`Removed ${name}'s access.`);
    } catch (err) {
      setListError(errorMessage(err, "Couldn't remove access."));
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          canManage ? (
            <Button size="sm" />
          ) : (
            <Button size="sm" variant="ghost" aria-label="See who has access" />
          )
        }
      >
        {canManage ? <UserPlus aria-hidden /> : <Users aria-hidden />}
        {canManage ? "Share" : <span className="hidden sm:inline">People</span>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{canManage ? "Share document" : "People with access"}</DialogTitle>
          <DialogDescription>
            {canManage
              ? "Invite people by email. Viewers can read; editors can also make changes."
              : "Only the owner can change who has access."}
          </DialogDescription>
        </DialogHeader>

        {list && (
          <GeneralAccess
            docId={docId}
            canManage={canManage}
            visibility={list.visibility}
            onChange={(visibility) => setList((prev) => (prev ? { ...prev, visibility } : prev))}
          />
        )}

        {canManage && (
          <form onSubmit={handleShare} noValidate className="grid gap-2">
            <Label htmlFor="share-email">Email</Label>
            <div className="flex gap-2">
              <Input
                id="share-email"
                type="email"
                autoComplete="off"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={formError ? true : undefined}
                aria-describedby={formError ? "share-email-error" : undefined}
                className="flex-1"
              />
              <RoleSelect value={role} onChange={setRole} label="Role for new person" disabled={submitting} />
            </div>
            {formError && (
              <p id="share-email-error" role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}
            <Button type="submit" disabled={submitting} className="justify-self-end">
              {submitting && <Loader2 className="animate-spin" aria-hidden />}
              Share
            </Button>
          </form>
        )}

        <section aria-labelledby="share-access-heading" className="grid gap-2">
          <h3 id="share-access-heading" className="text-sm font-medium">
            Who has access
          </h3>

          {loadError ? (
            <div role="alert" className="flex items-center justify-between gap-2 text-sm text-destructive">
              <span>{loadError}</span>
              <Button size="sm" variant="outline" onClick={() => void load()}>
                Retry
              </Button>
            </div>
          ) : !list ? (
            <div className="flex items-center gap-2 py-2 text-sm text-muted-foreground" aria-busy="true">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Loading…
            </div>
          ) : (
            <ul className="grid gap-1">
              <li className="flex items-center justify-between gap-2 py-1.5">
                <Person name={list.owner.name} email={list.owner.email} />
                <span className="pr-1 text-sm text-muted-foreground">Owner</span>
              </li>
              {list.shares.map((share) => (
                <li key={share.user.id} className="flex items-center justify-between gap-2 py-1.5">
                  <Person name={share.user.name} email={share.user.email} />
                  {canManage ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <RoleSelect
                        value={share.role}
                        label={`Role for ${share.user.name}`}
                        disabled={busyUserId === share.user.id}
                        onChange={(next) => {
                          if (next !== share.role) void handleRoleChange(share.user.id, share.user.email, next);
                        }}
                      />
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Remove ${share.user.name}`}
                        disabled={busyUserId === share.user.id}
                        onClick={() => void handleRemove(share.user.id, share.user.name)}
                      >
                        <X aria-hidden />
                      </Button>
                    </div>
                  ) : (
                    <span className="pr-1 text-sm text-muted-foreground">
                      {ROLE_LABEL[share.role]}
                    </span>
                  )}
                </li>
              ))}
              {list.shares.length === 0 && (
                <li className="py-2 text-sm text-muted-foreground">Not shared with anyone yet.</li>
              )}
            </ul>
          )}
          {listError && (
            <p role="alert" className="text-sm text-destructive">
              {listError}
            </p>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}
