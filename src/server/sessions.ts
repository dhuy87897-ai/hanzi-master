/**
 * Phien dang nhap (session) bang cookie.
 *
 * - Token ngau nhien 32 byte, luu trong DB kem thoi han 30 ngay.
 * - Cookie: httpOnly + SameSite=Lax => JavaScript khong doc duoc, khong gui
 *   nham qua trang khac.
 */

import { randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

import { findUserById, type AccountUser } from "./accounts";
import { getDb } from "./db";

export const SESSION_COOKIE = "hm_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** Request dang chay tren HTTPS hay khong (quyet dinh co gan `Secure` cho cookie hay khong). */
export function isSecure(req: NextRequest): boolean {
  const proto = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");
  return proto === "https";
}

/** Tao phien moi cho nguoi dung va tra ve token. */
export function createSession(userId: string): string {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  getDb()
    .prepare("INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
    .run(token, userId, now, now + SESSION_TTL_MS);
  return token;
}

/** Doc token tu request. */
export function readSessionToken(req: NextRequest): string | null {
  return req.cookies.get(SESSION_COOKIE)?.value ?? null;
}

/** Tra ve nguoi dung theo token phien (null neu het han / khong ton tai). */
export function getSessionUser(req: NextRequest): AccountUser | null {
  const token = readSessionToken(req);
  if (!token) return null;
  const row = getDb()
    .prepare("SELECT user_id, expires_at FROM sessions WHERE token = ?")
    .get(token) as { user_id: string; expires_at: number } | undefined;
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    deleteSession(token);
    return null;
  }
  return findUserById(row.user_id);
}

/** Xoa phien. */
export function deleteSession(token: string): void {
  getDb().prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

/** Xoa phien cua nguoi dung theo id (dung khi doi mat khau / xoa tai khoan). */
export function deleteUserSessions(userId: string): void {
  getDb().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
}

/**
 * Gan cookie phien vao response.
 * @param secure true khi chay tren HTTPS. Khi dev o http://localhost,
 *   trinh duyet se BO QUA cookie co Secure -> phai tat de dang nhap duoc.
 */
export function setSessionCookie(res: NextResponse, token: string, secure = false): void {
  res.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

/** Xoa cookie phien. */
export function clearSessionCookie(res: NextResponse, secure = false): void {
  res.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
}
