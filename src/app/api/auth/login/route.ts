import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { authenticate, normalizeEmail } from "@/server/accounts";
import { RATE_LIMITS, hit, limitByIp, tooManyRequests } from "@/server/rate-limit";
import { createSession, isSecure, setSessionCookie } from "@/server/sessions";

/** Dang nhap bang email + mat khau. */
export async function POST(req: NextRequest) {
  const blocked = limitByIp(req, "login", RATE_LIMITS.loginIp);
  if (blocked) return blocked;

  let body: { email?: string; password?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  const email = (body.email ?? "").trim();
  const password = body.password ?? "";
  if (!email || !password) {
    return NextResponse.json({ error: "Vui lòng nhập email và mật khẩu." }, { status: 400 });
  }

  // Gioi han theo email: chan do mat khau mot tai khoan tu nhieu IP khac nhau.
  const perEmail = hit(`login-email:${normalizeEmail(email)}`, RATE_LIMITS.loginEmail);
  if (!perEmail.ok) return tooManyRequests(perEmail.retryAfterSec);

  const user = authenticate(email, password);
  if (!user) {
    // Thong diep chung chung: khong lo tai khoan co ton tai hay khong.
    return NextResponse.json({ error: "Email hoặc mật khẩu không đúng." }, { status: 401 });
  }

  const res = NextResponse.json({ user });
  setSessionCookie(res, createSession(user.id), isSecure(req));
  return res;
}
