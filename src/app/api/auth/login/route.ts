import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { authenticate } from "@/server/accounts";
import { createSession, isSecure, setSessionCookie } from "@/server/sessions";

/** Dang nhap bang email + mat khau. */
export async function POST(req: NextRequest) {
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

  const user = authenticate(email, password);
  if (!user) {
    // Thong diep chung chung: khong lo tai khoan co ton tai hay khong.
    return NextResponse.json({ error: "Email hoặc mật khẩu không đúng." }, { status: 401 });
  }

  const res = NextResponse.json({ user });
  setSessionCookie(res, createSession(user.id), isSecure(req));
  return res;
}
