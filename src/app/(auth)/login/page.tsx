import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { safeNextPath } from "@/components/auth/safe-next";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <AuthShell title="Log in" subtitle="Welcome back. Pick up where you left off.">
      <AuthForm mode="login" next={safeNextPath(next)} />
    </AuthShell>
  );
}
