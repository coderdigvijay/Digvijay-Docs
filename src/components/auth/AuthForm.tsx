"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiClientError, apiFetch, getFieldErrors } from "@/lib/api-client";
import { loginSchema, signupSchema, type PublicUser } from "@/modules/auth/schemas";
import { DemoAccounts } from "./DemoAccounts";

type Mode = "login" | "signup";
type Field = "name" | "email" | "password";
type FieldErrors = Partial<Record<Field, string>>;

const COPY = {
  login: { submit: "Log in", pending: "Logging in…", alt: "No account yet?", altLink: "Create one", altHref: "/signup" },
  signup: { submit: "Create account", pending: "Creating account…", alt: "Already have an account?", altLink: "Log in", altHref: "/login" },
} as const;

function firstErrors(errors: Record<string, string[] | undefined>): FieldErrors {
  const out: FieldErrors = {};
  for (const key of ["name", "email", "password"] as const) {
    const msg = errors[key]?.[0];
    if (msg) out[key] = msg;
  }
  return out;
}

export function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const router = useRouter();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const copy = COPY[mode];

  function update(field: Field, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    if (fieldErrors[field]) setFieldErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    // Same Zod schemas the API uses, so client hints never disagree with the server.
    const parsed =
      mode === "signup"
        ? signupSchema.safeParse(values)
        : loginSchema.safeParse({ email: values.email, password: values.password });
    if (!parsed.success) {
      setFieldErrors(firstErrors(z.flattenError(parsed.error).fieldErrors));
      return;
    }

    setPending(true);
    try {
      await apiFetch<{ user: PublicUser }>(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      router.replace(next);
      router.refresh();
    } catch (err) {
      setPending(false);
      if (err instanceof ApiClientError && err.status === 400) {
        const fe = firstErrors(getFieldErrors(err));
        if (Object.keys(fe).length > 0) return setFieldErrors(fe);
      }
      if (err instanceof ApiClientError && err.status === 409) {
        return setFieldErrors({ email: err.message || "Email already registered" });
      }
      // Login failures stay generic on purpose: never say which of email/password was wrong.
      setFormError(
        err instanceof ApiClientError && (err.status === 401 || err.status === 0)
          ? err.message
          : "Something went wrong. Please try again.",
      );
    }
  }

  function fillDemo(email: string, password: string) {
    setValues((v) => ({ ...v, email, password }));
    setFieldErrors({});
    setFormError(null);
  }

  return (
    <>
      <form noValidate onSubmit={onSubmit} className="space-y-4" aria-busy={pending}>
        {mode === "signup" && (
          <TextField
            id="name"
            label="Name"
            autoComplete="name"
            value={values.name}
            error={fieldErrors.name}
            onChange={(v) => update("name", v)}
          />
        )}
        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          error={fieldErrors.email}
          onChange={(v) => update("email", v)}
        />
        <TextField
          id="password"
          label="Password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          hint={mode === "signup" ? "At least 8 characters." : undefined}
          value={values.password}
          error={fieldErrors.password}
          onChange={(v) => update("password", v)}
        />

        {formError && (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {formError}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? copy.pending : copy.submit}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          {copy.alt}{" "}
          <Link
            href={next === "/documents" ? copy.altHref : `${copy.altHref}?next=${encodeURIComponent(next)}`}
            className="font-medium text-primary underline-offset-4 hover:underline focus-visible:underline"
          >
            {copy.altLink}
          </Link>
        </p>
      </form>
      {mode === "login" && <DemoAccounts onPick={fillDemo} />}
    </>
  );
}

type TextFieldProps = {
  id: Field;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  type?: string;
  autoComplete?: string;
};

function TextField({ id, label, value, onChange, error, hint, type = "text", autoComplete }: TextFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="h-9"
      />
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
