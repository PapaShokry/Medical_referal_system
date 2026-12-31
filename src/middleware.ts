import { NextResponse, type NextRequest } from "next/server";

/**
 * Sends a visitor without a Supabase session to the sign-in page.
 *
 * This only checks that a session cookie is present; whether the session is
 * still valid, and whether the person has an application role, is decided by
 * the server on every request, not here.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/login") return NextResponse.next();

  const hasSession = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("auth-token"));

  if (hasSession) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|brand|favicon.ico).*)"],
};
