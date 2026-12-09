/**
 * Tai khoan nguoi dung: tao, tim kiem va kiem tra mat khau.
 *
 * Mat khau duoc bam bang scrypt (node:crypto) - khong can thu vien ngoai,
 * khong luu mat khau goc. Format luu tru: "scrypt$<salt hex>$<key hex>".
 */

import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";

import { getDb } from "./db";

/** Thong tin nguoi dung gui ra ngoai (khong co mat khau). */
export interface AccountUser {
  id: string;
  email: string;
  name: string;
  createdAt: number;
}

interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: number;
}

/** Chuan hoa email: trim + viet thuong. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Bam mat khau bang scrypt + salt ngau nhien. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

/** Kiem tra mat khau co khop voi ban luu khong (so sanh thoi gian hang). */
export function verifyPassword(password: string, stored: string): boolean {
  const [alg, saltHex, keyHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !keyHex) return false;
  try {
    const salt = Buffer.from(saltHex, "hex");
    const key = Buffer.from(keyHex, "hex");
    const test = scryptSync(password, salt, key.length);
    return test.length === key.length && timingSafeEqual(test, key);
  } catch {
    return false;
  }
}

function toUser(row: UserRow): AccountUser {
  return { id: row.id, email: row.email, name: row.name, createdAt: row.created_at };
}

/** Tim nguoi dung theo email. */
export function findUserByEmail(email: string): (AccountUser & { passwordHash: string }) | null {
  const row = getDb()
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(normalizeEmail(email)) as UserRow | undefined;
  if (!row) return null;
  return { ...toUser(row), passwordHash: row.password_hash };
}

/** Tim nguoi dung theo id. */
export function findUserById(id: string): AccountUser | null {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
  return row ? toUser(row) : null;
}

/**
 * Tao tai khoan moi.
 * @throws Error voi thong diep tieng Viet khi email da ton tai.
 */
export function createUser(email: string, name: string, password: string): AccountUser {
  const mail = normalizeEmail(email);
  if (findUserByEmail(mail)) throw new Error("Email này đã được dùng.");
  const id = randomUUID();
  const now = Date.now();
  getDb()
    .prepare(
      "INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .run(id, mail, name.trim(), hashPassword(password), now);
  return { id, email: mail, name: name.trim(), createdAt: now };
}

/** Kiem tra email + mat khau. */
export function authenticate(email: string, password: string): AccountUser | null {
  const user = findUserByEmail(email);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt };
}

/** Kiem tra email co dung dinh dang kiem soat duoc khong. */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
