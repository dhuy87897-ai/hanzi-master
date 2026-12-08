import { describe, expect, it } from "vitest";

import { allGrammarPoints, allScenarios, allSentences } from "@/core/data";
import { splitPinyinSyllables } from "@/lib/pinyin_syllables";

const HAN = /[\u4e00-\u9fa5]/g;

/** So chu Han trong mot chuoi. */
function hanCount(text: string): number {
  return text.match(HAN)?.length ?? 0;
}

/** Bo dau cham khi so sanh tu khoa voi loi thoai. */
function normalize(text: string): string {
  return text.replace(/[\u2026\.\u3002]/g, "");
}

describe("ngan hang cau mau", () => {
  it("du 121 cau", () => {
    expect(allSentences).toHaveLength(121);
  });

  it("co du kieu cau: hoi, menh lenh, hoi thoai", () => {
    const byType = allSentences.reduce<Record<string, number>>((acc, s) => {
      acc[s.type] = (acc[s.type] ?? 0) + 1;
      return acc;
    }, {});
    expect(byType.question ?? 0).toBeGreaterThanOrEqual(25);
    expect(byType.imperative ?? 0).toBeGreaterThanOrEqual(10);
    expect(byType.dialogue ?? 0).toBeGreaterThanOrEqual(4);
    expect(byType.statement ?? 0).toBeGreaterThanOrEqual(60);
  });

  it("moi cap deu co cau hoi va cau menh lenh", () => {
    for (const level of [1, 2, 3, 4]) {
      const inLevel = allSentences.filter((s) => s.level === level);
      expect(inLevel.some((s) => s.type === "question")).toBe(true);
      expect(inLevel.some((s) => s.type === "imperative")).toBe(true);
    }
  });

  it("khong co cau trung", () => {
    const seen = new Set<string>();
    for (const s of allSentences) {
      const key = s.zh.replace(/[\s\u3002\uff0c\uff1f\uff01\u3001,?!]/g, "");
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  it("so am tiet pinyin luon khop so chu Han", () => {
    for (const s of allSentences) {
      expect(splitPinyinSyllables(s.py).length).toBe(hanCount(s.zh));
    }
  });
});

describe("kich ban hoi thoai", () => {
  it("du 17 kich ban", () => {
    expect(allScenarios).toHaveLength(17);
  });

  it("phu het 10 chu de", () => {
    const themes = new Set(allScenarios.map((s) => s.theme));
    for (const theme of [
      "intro",
      "shopping",
      "food",
      "travel",
      "work",
      "family",
      "health",
      "study",
      "city",
      "phone",
    ] as const) {
      expect(themes.has(theme)).toBe(true);
    }
  });

  it("moi luot thoai khop so am tiet", () => {
    for (const sc of allScenarios) {
      for (const line of [sc.opening, ...sc.lines]) {
        expect(splitPinyinSyllables(line.py).length).toBe(hanCount(line.zh));
      }
      for (const reply of sc.suggestedReplies) {
        expect(splitPinyinSyllables(reply.py).length).toBe(hanCount(reply.zh));
      }
    }
  });

  it("tu khoa deu xuat hien trong loi thoai", () => {
    for (const sc of allScenarios) {
      const text = [sc.opening.zh, ...sc.lines.map((l) => l.zh)].join("");
      for (const kw of sc.keyWords) {
        const clean = normalize(kw);
        if (!clean) continue;
        expect(text.includes(clean)).toBe(true);
      }
    }
  });

  it("moi kich ban co toi thieu 3 goi y tra loi", () => {
    for (const sc of allScenarios) {
      expect(sc.suggestedReplies.length).toBeGreaterThanOrEqual(3);
      expect(sc.lines.length).toBeGreaterThanOrEqual(5);
    }
  });
});

describe("diem ngu phap", () => {
  it("du 40 diem, moi cap it nhat 10", () => {
    expect(allGrammarPoints).toHaveLength(40);
    for (const level of [1, 2, 3, 4]) {
      expect(allGrammarPoints.filter((g) => g.level === level).length).toBeGreaterThanOrEqual(10);
    }
  });

  it("vi du khop so am tiet", () => {
    for (const g of allGrammarPoints) {
      expect(g.examples.length).toBeGreaterThan(0);
      for (const ex of g.examples) {
        expect(splitPinyinSyllables(ex.py).length).toBe(hanCount(ex.zh));
      }
    }
  });

  it("id diem ngu phap la duy nhat", () => {
    const ids = new Set(allGrammarPoints.map((g) => g.id));
    expect(ids.size).toBe(allGrammarPoints.length);
  });
});
