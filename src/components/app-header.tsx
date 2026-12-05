import Link from "next/link";
import { LogoMark } from "@/components/auth/AuthShell";
import { UserMenu } from "@/components/user-menu";
import type { PublicUser } from "@/modules/auth/schemas";
import { APP_NAME } from "@/lib/brand";

/** Top app bar for signed-in screens: product mark on the left, account menu on the right. */
export function AppHeader({ user }: { user: PublicUser }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/documents"
          className="flex items-center gap-2 rounded-md text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <LogoMark className="size-5" />
          <span className="text-sm font-semibold tracking-tight">{APP_NAME}</span>
        </Link>
        <UserMenu user={user} />
      </div>
    </header>
  );
}
