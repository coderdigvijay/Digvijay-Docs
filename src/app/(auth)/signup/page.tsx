import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { safeNextPath } from "@/components/auth/safe-next";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  return (
    <AuthShell title="Create your account" subtitle="Write, import and share documents with your team.">
      <AuthForm mode="signup" next={safeNextPath(next)} />
    </AuthShell>
  );
}
