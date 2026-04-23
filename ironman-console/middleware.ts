import { NextRequest, NextResponse } from "next/server";

const AUTH_COOKIE = "ic_auth";

async function expectedToken(password: string): Promise<string> {
  const enc = new TextEncoder();
  const hash = await crypto.subtle.digest("SHA-256", enc.encode(password));
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPublic =
    pathname.startsWith("/unlock") ||
    pathname.startsWith("/api/unlock") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon");

  if (isPublic) return NextResponse.next();

  const password = process.env.CONSOLE_PASSWORD;
  // If no password is set, open access (dev mode) — but warn via header.
  if (!password) {
    const res = NextResponse.next();
    res.headers.set("x-ic-auth", "no-password-set");
    return res;
  }

  const cookie = req.cookies.get(AUTH_COOKIE)?.value;
  if (!cookie) {
    const url = req.nextUrl.clone();
    url.pathname = "/unlock";
    return NextResponse.redirect(url);
  }

  const expected = await expectedToken(password);
  if (cookie !== expected) {
    const url = req.nextUrl.clone();
    url.pathname = "/unlock";
    const res = NextResponse.redirect(url);
    res.cookies.delete(AUTH_COOKIE);
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|favicon.ico).*)"],
};
