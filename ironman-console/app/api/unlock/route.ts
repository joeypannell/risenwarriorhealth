import { NextRequest, NextResponse } from "next/server";

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    password?: string;
  };
  const expected = process.env.CONSOLE_PASSWORD;
  if (!expected) {
    return NextResponse.json(
      { ok: false, error: "CONSOLE_PASSWORD not configured" },
      { status: 503 }
    );
  }
  if (!body.password || body.password !== expected) {
    return NextResponse.json(
      { ok: false, error: "invalid credentials" },
      { status: 401 }
    );
  }
  const token = await sha256Hex(expected);
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: "ic_auth",
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  return res;
}
