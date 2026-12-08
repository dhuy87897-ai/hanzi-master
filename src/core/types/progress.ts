/**
 * Kieu du lieu theo doi tien do.
 */

import type { HSKLevel } from "./hsk";

/** Mot muc trong lich o lặp lai ngắt quang (SRS). */
export interface SrsCard {
  wordId: string;
  level: HSKLevel;
  /** So lan da dung lien tiep. */
  streak: number;
  /** Khoang cach don vi: giay. */
  interval: number;
  /** Do kho (0..5) - cang cao cang kho. */
  ease: number;
  /** Thoi diem len lich lai (timestamp ms). */
  dueAt: number;
  /** So lan da review. */
  reviews: number;
  /** So lan sai. */
  lapses: number;
}

/** Chien luc SRS (SM-2 bien the). */
export type ReviewGrade = 0 | 1 | 2 | 3;

/** Tin tuc ky nang. */
export interface SkillStat {
  key: string;
  label: string;
  value: number;
  max?: number;
}

/** Tong hop tien do cua 1 cap HSK. */
export interface LevelProgress {
  level: HSKLevel;
  /** So tu da hoc. */
  learned: number;
  /** Tong so tu. */
  total: number;
  /** Ty le thuoc 0..100. */
  percent: number;
  /** Diem trung binh cua cac the da review. */
  averageScore: number;
}

/** Snapshot tong the. */
export interface ProgressSnapshot {
  xp: number;
  streak: number;
  /** Chuoi ngay lien tiep. */
  lastActiveDate: string;
  totalMinutes: number;
  levels: LevelProgress[];
  /** Ty le chinh xac tong the (%). */
  accuracy: number;
  /** So phat am da cham. */
  pronunciationAttempts: number;
  /** Diem phat am trung binh. */
  averagePronunciation: number;
}

/** Cau hoi trong phong van luyen tap. */
export interface DailyChallenge {
  date: string;
  questions: ChallengeQuestion[];
}

/** Mot cau hoi luyen tap. */
export interface ChallengeQuestion {
  id: string;
  kind: "meaning" | "listen" | "fill" | "order" | "translate";
  prompt: string;
  options?: string[];
  answer: string;
  explanation?: string;
  level: HSKLevel;
}
