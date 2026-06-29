import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const session = req.auth;
  const role = session?.user?.role;
  const path = nextUrl.pathname;

  const isAuthed = !!session;
  const onLogin = path === "/login";

  const homeFor = (r?: string) =>
    r === "ADMIN" ? "/admin" : r === "STAFF" ? "/staff" : "/dashboard";

  // Not logged in → only /login allowed
  if (!isAuthed && !onLogin) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  // Logged in and visiting /login → send to their home
  if (isAuthed && onLogin) {
    return NextResponse.redirect(new URL(homeFor(role), nextUrl));
  }

  // /admin is ADMIN-only
  if (path.startsWith("/admin") && role !== "ADMIN") {
    return NextResponse.redirect(new URL(homeFor(role), nextUrl));
  }

  // /staff is STAFF-only
  if (path.startsWith("/staff") && role !== "STAFF") {
    return NextResponse.redirect(new URL(homeFor(role), nextUrl));
  }

  // Client area (dashboard + client chapter view) is CLIENT-only
  if (
    (path === "/dashboard" || path.startsWith("/chapter")) &&
    role !== "CLIENT"
  ) {
    return NextResponse.redirect(new URL(homeFor(role), nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  // Protect everything except Next internals, the auth API, file serving, and static assets
  matcher: [
    "/((?!api/auth|api/files|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico)$).*)",
  ],
};
