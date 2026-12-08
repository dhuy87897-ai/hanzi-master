import { describe, expect, it } from "vitest";

import {
  buryCard,
  createCard,
  DEFAULT_EASE,
  getDueCards,
  isDue,
  MAX_INTERVAL_DAYS,
  scheduleCard,
  summarizeDeck,
} from "@/core/srs/spaced-repetition";

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_700_000_000_000;

describe("createCard", () => {
  it("tao the moi voi gia tri mac dinh", () => {
    const c = createCard("hsk1-w001", 1);
    expect(c.wordId).toBe("hsk1-w001");
    expect(c.level).toBe(1);
    expect(c.streak).toBe(0);
    expect(c.interval).toBe(0);
    expect(c.ease).toBe(DEFAULT_EASE);
    expect(c.reviews).toBe(0);
    expect(c.lapses).toBe(0);
  });
});

describe("scheduleCard", () => {
  it("quen -> hen lai trong 10 phut, tang lapse, giam ease", () => {
    const c = createCard("hsk1-w001", 1);
    const n = scheduleCard(c, 0, NOW);
    expect(n.streak).toBe(0);
    expect(n.lapses).toBe(1);
    expect(n.ease).toBeCloseTo(DEFAULT_EASE - 0.2, 5);
    expect(n.interval).toBe(0);
    expect(n.dueAt).toBe(NOW + 10 * 60 * 1000);
    expect(n.reviews).toBe(1);
  });

  it("quen o muc 1 -> giam ease nhe hon", () => {
    const c = createCard("hsk1-w001", 1);
    expect(scheduleCard(c, 1, NOW).ease).toBeCloseTo(DEFAULT_EASE - 0.05, 5);
  });

  it("lan review dau -> 1 ngay", () => {
    const c = createCard("hsk1-w001", 1);
    const n = scheduleCard(c, 3, NOW);
    expect(n.streak).toBe(1);
    expect(n.interval).toBe(1);
    expect(n.dueAt).toBe(NOW + DAY);
    expect(n.ease).toBeCloseTo(DEFAULT_EASE + 0.15, 5);
  });

  it("lan review thu hai -> 3 ngay, thu ba -> 7 ngay", () => {
    const c1 = scheduleCard(createCard("w", 1), 2, NOW);
    expect(c1.interval).toBe(1);
    const c2 = scheduleCard(c1, 2, NOW);
    expect(c2.interval).toBe(3);
    const c3 = scheduleCard(c2, 2, NOW);
    expect(c3.interval).toBe(7);
  });

  it("dung khoang cach lon hon khi gap", () => {
    const c1 = scheduleCard(createCard("w", 1), 3, NOW);
    expect(c1.interval).toBe(1);
    const c2 = scheduleCard(c1, 3, NOW);
    expect(c2.interval).toBe(6);
  });

  it("khoang cach luon <= gioi han toi da", () => {
    let card = createCard("w", 1);
    for (let i = 0; i < 20; i++) {
      card = scheduleCard(card, 3, NOW);
      expect(card.interval).toBeLessThanOrEqual(MAX_INTERVAL_DAYS);
    }
  });

  it("khong lam doi the goc (khong mutate)", () => {
    const c = createCard("w", 1);
    scheduleCard(c, 3, NOW);
    expect(c.reviews).toBe(0);
    expect(c.interval).toBe(0);
  });
});

describe("isDue / getDueCards", () => {
  it("the da den han -> den lich", () => {
    const c = createCard("w", 1);
    expect(isDue({ ...c, dueAt: NOW - 1 }, NOW)).toBe(true);
    expect(isDue({ ...c, dueAt: NOW + 1000 }, NOW)).toBe(false);
  });

  it("loc ra the den lich", () => {
    const a = { ...createCard("a", 1), dueAt: NOW - 1 };
    const b = { ...createCard("b", 1), dueAt: NOW + 100_000 };
    expect(getDueCards([a, b], NOW)).toHaveLength(1);
  });
});

describe("summarizeDeck", () => {
  it("tom tat bo the", () => {
    const cards = [
      { ...createCard("a", 1), dueAt: NOW - 1, interval: 1 },
      { ...createCard("b", 1), dueAt: NOW + 100_000, interval: 30 },
    ];
    const s = summarizeDeck(cards, 2, NOW);
    expect(s.total).toBe(2);
    expect(s.due).toBe(1);
    expect(s.young).toBe(1);
    expect(s.mature).toBe(1);
    expect(s.learned).toBe(2);
    expect(s.averageEase).toBeCloseTo(DEFAULT_EASE, 2);
  });

  it("bo the rong -> 0 the, ease mac dinh", () => {
    const s = summarizeDeck([], 0);
    expect(s.total).toBe(0);
    expect(s.averageEase).toBe(DEFAULT_EASE);
  });
});

describe("buryCard", () => {
  it("day len 7 ngay, reset streak", () => {
    const c = { ...createCard("w", 1), streak: 3, interval: 10 };
    const b = buryCard(c, NOW);
    expect(b.streak).toBe(0);
    expect(b.interval).toBe(0);
    expect(b.dueAt).toBe(NOW + 7 * DAY);
    expect(b.ease).toBeCloseTo(DEFAULT_EASE - 0.15, 5);
  });
});
