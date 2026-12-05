import { NextResponse, type NextRequest } from "next/server";
import { DEV_SESSION_SECRET } from "@/lib/dev-defaults";
import { SESSION_COOKIE, verifySession } from "@/modules/auth/session-token";

// UX only: redirects pages by login state. API routes authorize themselves (the real boundary).
const AUTH_PAGES = ["/login", "/signup"];
// Public read-only links (E-5) are viewable logged in or out; the API checks the token.
const PUBLIC_PREFIX = "/p/";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith(PUBLIC_PREFIX)) return NextResponse.next();

  const secret = process.env.SESSION_SECRET ?? (process.env.NODE_ENV === "production" ? "" : DEV_SESSION_SECRET);
  const userId = secret ? await verifySession(req.cookies.get(SESSION_COOKIE)?.value, secret) : null;
  const onAuthPage = AUTH_PAGES.includes(pathname);

  if (!userId && !onAuthPage) {
    const url = new URL("/login", req.url);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (userId && (onAuthPage || pathname === "/")) return NextResponse.redirect(new URL("/documents", req.url));
  return NextResponse.next();
}

export const config = {
  // Pages only: skip API routes, Next internals and files with an extension (public assets).
  // The dot MUST be escaped as "\\." in this string — an unescaped "." matched nearly every path.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
