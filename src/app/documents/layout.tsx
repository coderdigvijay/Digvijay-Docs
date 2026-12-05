import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { getCurrentUser } from "@/modules/auth/service";

// proxy.ts already gates this route on the cookie; this re-checks the session against the DB
// (e.g. a deleted user with a still-valid token) and supplies the user for the header.
export default async function DocumentsLayout({ children }: LayoutProps<"/documents">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/documents");

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <AppHeader user={user} />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
