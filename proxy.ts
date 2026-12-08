import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isValidToken, SESSION_COOKIE } from "@/lib/auth";

// Gate every page behind the shared passcode cookie.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/login" || pathname.startsWith("/login/")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (await isValidToken(token)) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // Everything except Next internals, favicon/icons and files with an extension.
    "/((?!_next/static|_next/image|favicon\\.ico|icon|apple-icon|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
