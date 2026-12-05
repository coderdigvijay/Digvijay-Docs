import Link from "next/link";
import type { ReactNode } from "react";
import { APP_NAME } from "@/lib/brand";

type Props = { title: string; subtitle: string; children: ReactNode; aside?: ReactNode };

/** Centered card layout shared by the login and signup screens. */
export function AuthShell({ title, subtitle, children, aside }: Props) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-8 flex items-center justify-center gap-2 rounded-md text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <LogoMark />
          <span className="text-base font-semibold tracking-tight">{APP_NAME}</span>
        </Link>
        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </section>
        {aside}
      </div>
    </main>
  );
}

/** Small typographic mark: a folded page corner, drawn with currentColor so it follows tokens. */
export function LogoMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
      <path d="M6 2.75h8.5L19.25 7.5v13.75H6z" className="fill-card stroke-foreground" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M14.5 2.75V7.5h4.75" className="stroke-foreground" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9 12h7M9 15h7M9 18h4" className="stroke-primary" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
