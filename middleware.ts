import { getSessionCookie } from "better-auth/cookies";
import createIntlMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createIntlMiddleware(routing);

export function middleware(request: NextRequest) {
  const [, locale, path = ""] =
    request.nextUrl.pathname.match(/^\/(fr|en)(\/.*)?$/) ?? [];

  // Only a quick redirect for signed-out visitors. This does not validate the
  // session: pages and server actions check the user themselves.
  if (locale && !getSessionCookie(request)) {
    if (path.startsWith("/admin"))
      return NextResponse.redirect(new URL(`/${locale}`, request.url));
    if (path.startsWith("/orders"))
      return NextResponse.redirect(new URL(`/${locale}/login`, request.url));
  }

  return intlMiddleware(request);
}

export const config = {
  // Everything except Next.js internals, API routes and files with extensions
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api|.*\\..*).*)"],
};
