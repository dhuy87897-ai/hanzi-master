import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { clearSessionCookie, deleteSession, isSecure, readSessionToken } from "@/server/sessions";

/** Dang xuat: xoa phien tren may chu va xoa cookie. */
export async function POST(req: NextRequest) {
  const token = readSessionToken(req);
  if (token) deleteSession(token);
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res, isSecure(req));
  return res;
}
