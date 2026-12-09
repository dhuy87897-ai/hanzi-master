/**
 * Luu va tai tien do theo tai khoan.
 *
 * Khi ghi, du lieu moi duoc GOP voi du lieu dang co tren may chu (khong thay
 * the truc tiep) de khong bao gio mat tien do cua nguoi hoc.
 */

import { mergeProgress, readSyncedProgress } from "@/core/sync/merge";
import type { SyncedProgress } from "@/core/sync/types";

import { getDb } from "./db";

/** Doc tien do dang luu cua nguoi dung (null neu chua co). */
export function loadProgress(userId: string): SyncedProgress | null {
  const row = getDb()
    .prepare("SELECT data FROM progress WHERE user_id = ?")
    .get(userId) as { data: string } | undefined;
  if (!row) return null;
  try {
    return readSyncedProgress(JSON.parse(row.data) as Partial<SyncedProgress>);
  } catch {
    return null;
  }
}

/**
 * Gop va luu tien do.
 * @returns Ban vua luu (da gop voi du lieu cu).
 */
export function saveProgress(userId: string, incoming: Partial<SyncedProgress>): SyncedProgress {
  const current = loadProgress(userId);
  const merged = mergeProgress(current, incoming);
  const now = Date.now();
  getDb()
    .prepare(
      `INSERT INTO progress (user_id, data, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    )
    .run(userId, JSON.stringify(merged), now);
  return merged;
}
