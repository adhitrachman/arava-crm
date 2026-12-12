import { NextResponse } from "next/server";
import { SESSION_COOKIE, createSessionToken, getExpectedCredentials } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const expected = getExpectedCredentials();

  if (body.username !== expected.username || body.password !== expected.password) {
    return NextResponse.json({ error: "Username atau password salah" }, { status: 401 });
  }

  const token = createSessionToken(expected.username);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  return res;
}
