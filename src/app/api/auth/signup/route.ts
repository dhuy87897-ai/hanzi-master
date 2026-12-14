import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { createUser, isValidEmail } from "@/server/accounts";
import { RATE_LIMITS, limitByIp } from "@/server/rate-limit";
import { createSession, isSecure, setSessionCookie } from "@/server/sessions";

/** Tao tai khoan moi + dang nhap ngay (dat cookie phien). */
export async function POST(req: NextRequest) {
  const blocked = limitByIp(req, "signup", RATE_LIMITS.signup);
  if (blocked) return blocked;

  let body: { email?: string; password?: string; name?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  const email = (body.email ?? "").trim();
  const password = body.password ?? "";
  const name = (body.name ?? "").trim() || email.split("@")[0] || "Người học";

  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "Email không hợp lệ." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Mật khẩu phải có ít nhất 8 ký tự." }, { status: 400 });
  }
  if (name.length > 60) {
    return NextResponse.json({ error: "Tên quá dài (tối đa 60 ký tự)." }, { status: 400 });
  }

  try {
    const user = createUser(email, name, password);
    const res = NextResponse.json({ user });
    setSessionCookie(res, createSession(user.id), isSecure(req));
    return res;
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Không tạo được tài khoản." },
      { status: 400 },
    );
  }
}
