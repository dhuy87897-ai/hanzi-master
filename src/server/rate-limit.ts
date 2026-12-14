/**
 * Gioi han so lan goi API (rate limit) trong bo nho.
 *
 * Muc dich:
 *  - Chong do mat khau o /api/auth/login va tao tai khoan rac o /api/auth/signup.
 *  - Chan viec goi lien tuc cac API ton tien (TTS, AI roleplay, Whisper, Azure)
 *    bang khoa API cua chu app.
 *
 * Cach lam: cua so co dinh (fixed window) theo khoa, vi du "tts:<ip>".
 * Bo dem nam trong bo nho cua mot tien trinh Node — hop voi cach chay hien tai
 * (mot may chu + SQLite). Neu chay nhieu tien trinh / serverless thi can chuyen
 * sang bo dem dung chung (Redis...).
 */

import { NextResponse } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/** Don dep khi bang qua lon de tranh ro ri bo nho. */
const MAX_BUCKETS = 10_000;

export interface RateLimitRule {
  /** So lan toi da trong mot cua so. */
  limit: number;
  /** Do dai cua so (ms). */
  windowMs: number;
}

export interface RateLimitResult {
  ok: boolean;
  /** So giay can cho truoc khi thu lai (khi ok = false). */
  retryAfterSec: number;
}

/** Cac muc gioi han dung trong app. */
export const RATE_LIMITS = {
  /** Dang nhap: theo IP. */
  loginIp: { limit: 20, windowMs: 15 * 60_000 },
  /** Dang nhap: theo email (chong do mat khau mot tai khoan tu nhieu IP). */
  loginEmail: { limit: 10, windowMs: 15 * 60_000 },
  /** Dang ky: theo IP. */
  signup: { limit: 5, windowMs: 60 * 60_000 },
  /** TTS: moi lan bam "Nghe" la mot lan goi. */
  tts: { limit: 60, windowMs: 60_000 },
  /** AI roleplay, Whisper, Azure: ton tien hon. */
  ai: { limit: 20, windowMs: 60_000 },
} satisfies Record<string, RateLimitRule>;

/** Tang bo dem va kiem tra con trong gioi han khong. */
export function hit(key: string, rule: RateLimitRule, now = Date.now()): RateLimitResult {
  if (buckets.size > MAX_BUCKETS) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }

  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + rule.windowMs };
    buckets.set(key, bucket);
  }
  bucket.count++;

  if (bucket.count > rule.limit) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  return { ok: true, retryAfterSec: 0 };
}

/** Xoa toan bo bo dem (dung trong test). */
export function resetRateLimits(): void {
  buckets.clear();
}

/**
 * Lay IP cua nguoi goi.
 * Sau reverse proxy (nginx, Vercel...) IP that nam o phan tu dau cua
 * x-forwarded-for. Khong co header -> gom chung vao "unknown".
 */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

/** Response 429 kem header Retry-After. */
export function tooManyRequests(retryAfterSec: number): NextResponse {
  return NextResponse.json(
    { error: `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${retryAfterSec} giây.` },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } },
  );
}

/**
 * Tien ich cho route: kiem tra gioi han theo IP.
 * @returns Response 429 neu vuot gioi han, null neu duoc phep.
 */
export function limitByIp(req: Request, name: string, rule: RateLimitRule): NextResponse | null {
  const result = hit(`${name}:${clientIp(req)}`, rule);
  return result.ok ? null : tooManyRequests(result.retryAfterSec);
}
