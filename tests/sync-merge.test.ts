import { describe, expect, it } from "vitest";

import { mergeProgress, readSyncedProgress, sameProgress } from "@/core/sync/merge";
import { emptySyncedProgress, type SyncedProgress } from "@/core/sync/types";

function card(id: string, reviews: number, dueAt: number) {
  return {
    wordId: id,
    level: 1 as const,
    streak: reviews,
    interval: 86400,
    ease: 2.5,
    dueAt,
    reviews,
    lapses: 0,
  };
}

describe("gop tien do", () => {
  it("lay gia tri lon hon cho cac truong tang dan", () => {
    const merged = mergeProgress(
      { xp: 100, streak: 3, totalMinutes: 40, pronunciationAttempts: 5, conversationSessions: 2 },
      { xp: 60, streak: 5, totalMinutes: 25, pronunciationAttempts: 9, conversationSessions: 1 },
    );
    expect(merged.xp).toBe(100);
    expect(merged.streak).toBe(5);
    expect(merged.totalMinutes).toBe(40);
    expect(merged.pronunciationAttempts).toBe(9);
    expect(merged.conversationSessions).toBe(2);
  });

  it("hop nhat danh sach tu da hoc va da luu", () => {
    const merged = mergeProgress(
      { learnedWordIds: ["a", "b"], savedWordIds: ["x"] },
      { learnedWordIds: ["b", "c"], savedWordIds: ["x", "y"] },
    );
    expect(merged.learnedWordIds.sort()).toEqual(["a", "b", "c"]);
    expect(merged.savedWordIds.sort()).toEqual(["x", "y"]);
  });

  it("lay ngay moi nhat cho lastActiveDate", () => {
    expect(mergeProgress({ lastActiveDate: "2026-01-02" }, { lastActiveDate: "2026-01-05" }).lastActiveDate).toBe(
      "2026-01-05",
    );
    expect(mergeProgress({ lastActiveDate: "2026-02-01" }, { lastActiveDate: "2026-01-05" }).lastActiveDate).toBe(
      "2026-02-01",
    );
  });

  it("lay the SRS da review nhieu hon", () => {
    const merged = mergeProgress(
      { srsCards: { w1: card("w1", 5, 1000) } },
      { srsCards: { w1: card("w1", 2, 9999), w2: card("w2", 1, 500) } },
    );
    expect(merged.srsCards.w1.reviews).toBe(5);
    expect(merged.srsCards.w1.dueAt).toBe(1000);
    expect(merged.srsCards.w2).toBeDefined();
  });

  it("khong lam mat tien do khi gop hai thiet bi", () => {
    const mayChu: SyncedProgress = {
      ...emptySyncedProgress(),
      xp: 50,
      learnedWordIds: ["a"],
      savedWordIds: ["s1"],
    };
    const dienThoai: SyncedProgress = {
      ...emptySyncedProgress(),
      xp: 80,
      learnedWordIds: ["b"],
      pronunciationScores: [70, 80],
    };
    const merged = mergeProgress(mayChu, dienThoai);
    expect(merged.xp).toBe(80);
    expect(merged.learnedWordIds.sort()).toEqual(["a", "b"]);
    expect(merged.savedWordIds).toEqual(["s1"]);
    expect(merged.pronunciationScores).toEqual([70, 80]);
  });

  it("diem phat am khong bi trung khi gop nhieu lan", () => {
    const a = { pronunciationScores: [10, 20], pronunciationAttempts: 2 };
    const once = mergeProgress(a, a);
    const twice = mergeProgress(once, a);
    expect(twice.pronunciationScores).toEqual([10, 20]);
    expect(twice.pronunciationAttempts).toBe(2);
  });

  it("du lieu hong khong lam sap store", () => {
    const merged = readSyncedProgress({
      xp: "khong phai so" as never,
      learnedWordIds: "khong phai mang" as never,
      srsCards: { w: { dueAt: "x" } as never },
    } as never);
    expect(merged.xp).toBe(0);
    expect(merged.learnedWordIds).toEqual([]);
    expect(Object.keys(merged.srsCards)).toEqual([]);
  });

  it("sameProgress chay dung voi null", () => {
    expect(sameProgress(null, emptySyncedProgress())).toBe(true);
    expect(sameProgress({ xp: 1 }, { xp: 1 })).toBe(true);
    expect(sameProgress({ xp: 1 }, { xp: 2 })).toBe(false);
  });
});
