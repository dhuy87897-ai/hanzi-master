/**
 * Ket noi SQLite cho phan tai khoan + dong bo tien do.
 *
 * - Mac dinh: file "./data/app.db" (co the dat DATABASE_PATH).
 * - Dung node:crypto + better-sqlite3: khong can dich vu ngoai nao.
 *
 * File nay chi dung o phia may chu (API route), khong bao gio import tu client.
 */

import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

let instance: Database.Database | null = null;

/** Lay (va mo neu can) ket noi DB, kem tao bang neu chua co. */
export function getDb(): Database.Database {
  if (instance) return instance;

  const file = process.env.DATABASE_PATH ?? join(process.cwd(), "data", "app.db");
  mkdirSync(dirname(file), { recursive: true });

  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      email         TEXT NOT NULL UNIQUE,
      name          TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at    INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token      TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS progress (
      user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      data       TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  `);

  instance = db;
  return db;
}
