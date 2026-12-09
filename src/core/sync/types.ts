/**
 * Kieu du lieu dung chung cho viec dong bo tien do giua may chu va trinh duyet.
 * File nay khong import gi ca React hay Node.js de dung duoc o ca hai noi.
 */

import type { SrsCard } from "@/core/types";

/**
 * Phan du lieu cua nguoi hoc duoc dong bo len tai khoan.
 * Chi gom cac truong "dich chuyen" giua cac thiet bi - khong gom ham.
 */
export interface SyncedProgress {
  /** Diem kinh nghiem. */
  xp: number;
  /** Chuoi ngay hoc lien tiep. */
  streak: number;
  /** Ngay hoc gan nhat (YYYY-MM-DD). */
  lastActiveDate: string;
  /** Tong so phut da hoc. */
  totalMinutes: number;
  /** ID cac tu da hoc. */
  learnedWordIds: string[];
  /** ID cac tu da luu vao so tu vung. */
  savedWordIds: string[];
  /** Bo the SRS theo tu vung. */
  srsCards: Record<string, SrsCard>;
  /** So lan luyen phat am. */
  pronunciationAttempts: number;
  /** Diem phat am ghi nhan (50 lan gan nhat). */
  pronunciationScores: number[];
  /** So phien hoi thoai da hoan thanh. */
  conversationSessions: number;
}

/** So duoc dong bo. */
export function emptySyncedProgress(): SyncedProgress {
  return {
    xp: 0,
    streak: 0,
    lastActiveDate: "",
    totalMinutes: 0,
    learnedWordIds: [],
    savedWordIds: [],
    srsCards: {},
    pronunciationAttempts: 0,
    pronunciationScores: [],
    conversationSessions: 0,
  };
}
