import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Route protection middleware
 * - Protects /dashboard/* routes
 * - Redirects authenticated users away from auth pages
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Read token from cookie
  const token = request.cookies.get("access_token")?.value;

  const isDashboard = pathname.startsWith("/dashboard");

  // Unauthenticated user trying to access dashboard
  if (isDashboard && !token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated user trying to access login/forgot pages
  // (allow reset-password even if logged in)
  if (token && (pathname === "/login" || pathname === "/forgot-password")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/login",
    "/forgot-password",
    "/reset-password",
  ],
};
