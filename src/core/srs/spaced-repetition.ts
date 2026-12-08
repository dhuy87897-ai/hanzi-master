/**
 * Lap lich lap lai ngat quang (Spaced Repetition) - bien the SM-2.
 *
 * Moc: moi tu duoc xep lich de quen lai dung luc can thiet.
 * - Diem "quen" (grade < 2) se dua the vao hang doi va giam khoang cach.
 * - Diem "de" (grade 3) tang khoang cach nhanh hon.
 * - He so do kho (ease) bien dong theo ket qua review.
 */

import type { ReviewGrade, SrsCard } from "@/core/types";

/** He so do kho ban dau. */
export const DEFAULT_EASE = 2.5;
/** Khoang cach toi thieu cho mot the da hoc (ngay). */
export const MIN_INTERVAL_DAYS = 1;
/** Khoang cach toi da cho mot the (ngay) - gioi han "thuoc vien". */
export const MAX_INTERVAL_DAYS = 180;
/** Thoi gian gap lai ngay trong ngay (phut) khi quen. */
export const RELEARN_MINUTES = 10;

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/** Tao the moi cho mot tu vung. */
export function createCard(wordId: string, level: SrsCard["level"]): SrsCard {
  return {
    wordId,
    level,
    streak: 0,
    interval: 0,
    ease: DEFAULT_EASE,
    dueAt: Date.now(),
    reviews: 0,
    lapses: 0,
  };
}

/** Tinh lai lich cho mot the sau khi nguoi dung review. */
export function scheduleCard(card: SrsCard, grade: ReviewGrade, now = Date.now()): SrsCard {
  const next: SrsCard = { ...card, reviews: card.reviews + 1 };

  if (grade <= 1) {
    // Chua nho -> phai hoc lai trong ngay
    next.streak = 0;
    next.lapses = card.lapses + 1;
    next.ease = Math.max(1.3, card.ease - (grade === 0 ? 0.2 : 0.05));
    next.interval = 0;
    next.dueAt = now + RELEARN_MINUTES * MINUTE_MS;
    return next;
  }

  next.streak = card.streak + 1;
  next.ease = Math.min(3.0, card.ease + (grade === 3 ? 0.15 : 0));
  next.interval = nextInterval(card, grade);
  next.dueAt = now + next.interval * DAY_MS;
  return next;
}

/** Tinh khoang cach moi (so ngay) theo lich thang va he so do kho. */
function nextInterval(card: SrsCard, grade: ReviewGrade): number {
  const prev = Math.max(card.interval, 0);

  if (prev === 0) {
    // The moi: lan 1 -> 1 ngay, lan 2 -> 3 ngay
    return card.streak === 0 ? 1 : 3;
  }
  if (prev === 1) {
    return grade === 3 ? 6 : 3;
  }
  if (prev === 3) {
    return grade === 3 ? 12 : 7;
  }

  const grown = Math.round(prev * card.ease);
  const adjusted = grade === 3 ? Math.round(grown * 1.25) : grown;
  return Math.min(MAX_INTERVAL_DAYS, Math.max(MIN_INTERVAL_DAYS, adjusted));
}

/** The co den lich review chua. */
export function isDue(card: SrsCard, now = Date.now()): boolean {
  return card.dueAt <= now;
}

/** Loc ra cac the den lich trong mot bo. */
export function getDueCards(cards: SrsCard[], now = Date.now()): SrsCard[] {
  return cards.filter((c) => isDue(c, now));
}

/**
 * Tom tat bo the de hien thi.
 * @param learned  so tu da hoc (khong con trong hang doi)
 */
export function summarizeDeck(cards: SrsCard[], learned = 0, now = Date.now()) {
  const due = cards.filter((c) => isDue(c, now)).length;
  const young = cards.filter((c) => c.interval < 3).length;
  const mature = cards.filter((c) => c.interval >= 21).length;
  const avgEase = cards.length
    ? cards.reduce((s, c) => s + c.ease, 0) / cards.length
    : DEFAULT_EASE;

  return {
    total: cards.length,
    due,
    young,
    mature,
    learned,
    averageEase: Math.round(avgEase * 100) / 100,
  };
}

/** Xoa the khi nguoi dung chu dong "bo qua". */
export function buryCard(card: SrsCard, now = Date.now()): SrsCard {
  return {
    ...card,
    streak: 0,
    interval: 0,
    ease: Math.max(1.3, card.ease - 0.15),
    dueAt: now + 7 * DAY_MS,
  };
}
