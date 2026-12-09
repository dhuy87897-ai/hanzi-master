/**
 * Gop hai ban sao tien do thanh mot ban chung.
 *
 * Nguyen tac: KHONG bao gio kiem mat tien do cua nguoi hoc, ke ca khi hai
 * thiet bi cung hoc trong khi khong co mang. Vi vay:
 *  - Cac truong "tang dan" (XP, so phut, so lan luyen) lay gia tri lon hon.
 *  - Cac danh sach (tu da hoc, tu da luu) lay hop nhat.
 *  - The SRS lay the nao da review nhieu hon; hoa bang thi lay lich den gan hon.
 *
 * Diem phat am: lay danh sach dai hon (khong noi hai ben de tranh trung lap
 * khi mot thiet bi day len nhieu lan).
 */

import type { SrsCard } from "@/core/types";
import { emptySyncedProgress, type SyncedProgress } from "./types";

/** Doc an toan mot phan tien do (du lieu cu co the thieu truong moi). */
export function readSyncedProgress(input: Partial<SyncedProgress> | null | undefined): SyncedProgress {
  const base = emptySyncedProgress();
  if (!input) return base;
  return {
    xp: num(input.xp),
    streak: num(input.streak),
    lastActiveDate: typeof input.lastActiveDate === "string" ? input.lastActiveDate : "",
    totalMinutes: num(input.totalMinutes),
    learnedWordIds: list(input.learnedWordIds),
    savedWordIds: list(input.savedWordIds),
    srsCards: cards(input.srsCards),
    pronunciationAttempts: num(input.pronunciationAttempts),
    pronunciationScores: numbers(input.pronunciationScores),
    conversationSessions: num(input.conversationSessions),
  };
}

function num(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function list(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

function numbers(value: unknown): number[] {
  return Array.isArray(value) ? value.filter((v): v is number => typeof v === "number") : [];
}

function cards(value: unknown): Record<string, SrsCard> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, SrsCard> = {};
  for (const [id, card] of Object.entries(value as Record<string, unknown>)) {
    if (!card || typeof card !== "object") continue;
    const c = card as Partial<SrsCard>;
    if (typeof c.dueAt !== "number" || typeof c.reviews !== "number") continue;
    out[id] = {
      wordId: typeof c.wordId === "string" ? c.wordId : id,
      level: (c.level ?? 1) as SrsCard["level"],
      streak: num(c.streak),
      interval: num(c.interval),
      ease: num(c.ease),
      dueAt: c.dueAt,
      reviews: c.reviews,
      lapses: num(c.lapses),
    };
  }
  return out;
}

/** Hop nhat hai danh sach chuoi, bo trung lap, giu thu tu. */
function union(a: string[], b: string[]): string[] {
  return Array.from(new Set([...a, ...b]));
}

/** Chon the SRS tot hon giua hai the. */
function betterCard(a: SrsCard | undefined, b: SrsCard | undefined): SrsCard | undefined {
  if (!a) return b;
  if (!b) return a;
  if (a.reviews !== b.reviews) return a.reviews > b.reviews ? a : b;
  return a.dueAt >= b.dueAt ? a : b;
}

/**
 * Gop hai ban tien do.
 * @param a Ban thu nhat (thuong la du lieu tren may chu)
 * @param b Ban thu hai (thuong la du lieu tren thiet bi)
 */
export function mergeProgress(
  a: Partial<SyncedProgress> | null | undefined,
  b: Partial<SyncedProgress> | null | undefined,
): SyncedProgress {
  const left = readSyncedProgress(a);
  const right = readSyncedProgress(b);

  const srsCards: Record<string, SrsCard> = { ...left.srsCards };
  for (const [id, card] of Object.entries(right.srsCards)) {
    srsCards[id] = betterCard(srsCards[id], card) ?? card;
  }

  return {
    xp: Math.max(left.xp, right.xp),
    streak: Math.max(left.streak, right.streak),
    lastActiveDate:
      left.lastActiveDate >= right.lastActiveDate ? left.lastActiveDate : right.lastActiveDate,
    totalMinutes: Math.max(left.totalMinutes, right.totalMinutes),
    learnedWordIds: union(left.learnedWordIds, right.learnedWordIds),
    savedWordIds: union(left.savedWordIds, right.savedWordIds),
    srsCards,
    pronunciationAttempts: Math.max(left.pronunciationAttempts, right.pronunciationAttempts),
    pronunciationScores:
      left.pronunciationScores.length >= right.pronunciationScores.length
        ? left.pronunciationScores
        : right.pronunciationScores,
    conversationSessions: Math.max(left.conversationSessions, right.conversationSessions),
  };
}

/** Hai ban tien do co giong nhau khong (dung de quyet dinh co can day len may chu khong). */
export function sameProgress(
  a: Partial<SyncedProgress> | null | undefined,
  b: Partial<SyncedProgress> | null | undefined,
): boolean {
  return JSON.stringify(readSyncedProgress(a)) === JSON.stringify(readSyncedProgress(b));
}
