"use client";

/**
 * Store tien do nguoi dung (client-side, luu vao localStorage).
 * Dung zustand + persist de du du lieu khi tai lai trang / dung dien thoai.
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type { HSKLevel, ReviewGrade, SrsCard } from "@/core/types";
import { createCard, scheduleCard } from "@/core/srs/spaced-repetition";

interface ProgressState {
  /** Diem kinh nghiem. */
  xp: number;
  /** Chuoi ngay hoc lien tiep. */
  streak: number;
  /** Ngay hoc gan nhat (dinh dang YYYY-MM-DD). */
  lastActiveDate: string;
  /** Tong so phut da hoc. */
  totalMinutes: number;
  /** ID cac tu da hoc. */
  learnedWordIds: string[];
  /** ID cac tu da luu vao so tu vung (danh dau sao). */
  savedWordIds: string[];
  /** Bo the SRS theo tu vung. */
  srsCards: Record<string, SrsCard>;
  /** So lan luyen phat am. */
  pronunciationAttempts: number;
  /** Diem phat am ghi nhan. */
  pronunciationScores: number[];
  /** So phien hoi thoai da hoan thanh. */
  conversationSessions: number;

  addXp: (amount: number) => void;
  addStudyTime: (minutes: number) => void;
  markStudiedToday: () => void;
  learnWord: (wordId: string, level: HSKLevel) => void;
  toggleSavedWord: (wordId: string) => void;
  reviewCard: (wordId: string, level: HSKLevel, grade: ReviewGrade) => void;
  addPronunciationResult: (score: number) => void;
  completeConversation: () => void;
  reset: () => void;
}

const today = () => new Date().toISOString().slice(0, 10);

/** Tinh chuoi ngay: neu hôm qua vua hoc -> +1, neu gap -> khoi dong lai. */
function nextStreak(streak: number, lastDate: string): number {
  if (!lastDate) return 1;
  const now = new Date();
  const last = new Date(lastDate);
  const diffDays = Math.round((now.setHours(0, 0, 0, 0) - last.setHours(0, 0, 0, 0)) / 86400000);
  if (diffDays === 0) return streak;
  if (diffDays === 1) return streak + 1;
  return 1;
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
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

      addXp: (amount) => set((s) => ({ xp: s.xp + amount })),

      addStudyTime: (minutes) => set((s) => ({ totalMinutes: s.totalMinutes + minutes })),

      markStudiedToday: () =>
        set((s) => ({
          streak: nextStreak(s.streak, s.lastActiveDate),
          lastActiveDate: today(),
        })),

      learnWord: (wordId, level) =>
        set((s) => {
          if (s.learnedWordIds.includes(wordId)) return s;
          const cards = { ...s.srsCards };
          if (!cards[wordId]) cards[wordId] = createCard(wordId, level);
          return { learnedWordIds: [...s.learnedWordIds, wordId], srsCards: cards };
        }),

      reviewCard: (wordId, level, grade) =>
        set((s) => {
          const existing = s.srsCards[wordId] ?? createCard(wordId, level);
          const updated = scheduleCard(existing, grade);
          return { srsCards: { ...s.srsCards, [wordId]: updated } };
        }),

      toggleSavedWord: (wordId) =>
        set((s) => {
          // Luon doc qua mot bien an toan: du lieu cu co the thieu truong moi
          const saved = s.savedWordIds ?? [];
          return {
            savedWordIds: saved.includes(wordId)
              ? saved.filter((id) => id !== wordId)
              : [...saved, wordId],
          };
        }),

      addPronunciationResult: (score) =>
        set((s) => ({
          pronunciationAttempts: s.pronunciationAttempts + 1,
          pronunciationScores: [...s.pronunciationScores, score].slice(-50),
        })),

      completeConversation: () => set((s) => ({ conversationSessions: s.conversationSessions + 1 })),

      reset: () =>
        set({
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
        }),
    }),
    {
      name: "hanzi-master-progress",
      storage: createJSONStorage(() => localStorage),
      version: 2,
      /**
       * Chuyen du lieu cu sang phien moi: bo sung truong moi (savedWordIds)
       * ma khong lam mat du lieu da hoc cua nguoi dung.
       */
      migrate: (persisted) => {
        const prev = (persisted ?? {}) as Partial<ProgressState>;
        return {
          ...prev,
          learnedWordIds: prev.learnedWordIds ?? [],
          savedWordIds: prev.savedWordIds ?? [],
          srsCards: prev.srsCards ?? {},
          pronunciationScores: prev.pronunciationScores ?? [],
        } as ProgressState;
      },
    },
  ),
);

/** Hook tien ich lay ty le chinh xac phat am trong 50 lan gan nhat. */
export function useAveragePronunciation(): number {
  const scores = useProgressStore((s) => s.pronunciationScores);
  if (!scores.length) return 0;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}
