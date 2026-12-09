import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { getSessionUser } from "@/server/sessions";

/**
 * Thong tin nguoi dung hien tai.
 * Tra 200 kem "user: null" khi chua dang nhap (khong phai 401) de trinh duyet
 * khong bao loi trong console khi nguoi dung van chua co tai khoan.
 */
export async function GET(req: NextRequest) {
  const user = getSessionUser(req);
  return NextResponse.json({ user });
}
