import { describe, expect, it } from "vitest";

import { allGrammarPoints, allScenarios, allSentences, allWords, getWords, searchWords } from "@/core/data";
import { defineLevel, wordId } from "@/core/data/hsk/schema";
import { detectTone, stripTones } from "@/lib/pinyin";
import { flattenVietnamese } from "@/lib/vietnamese";

describe("defineLevel", () => {
  it("sinh id, pyPlain va tone tu tuple", () => {
    const words = defineLevel(1, [["你好", "nǐ hǎo", "xin chào", "phrase"]]);
    expect(words).toHaveLength(1);
    expect(words[0].id).toBe("hsk1-w001");
    expect(words[0].pyPlain).toBe("nihao");
    expect(words[0].tone).toBe(3);
    expect(words[0].level).toBe(1);
  });

  it("chi gan vi du khi co du ca 3 truong", () => {
    const words = defineLevel(1, [
      ["你好", "nǐ hǎo", "xin chào", "phrase"],
      ["谢谢", "xièxie", "cảm ơn", "verb", "谢谢", "xièxie", "cảm ơn"],
    ]);
    expect(words[0].example).toBeUndefined();
    expect(words[1].example).toEqual({ zh: "谢谢", py: "xièxie", vi: "cảm ơn" });
  });

  it("wordId dinh dang 3 chu so", () => {
    expect(wordId(2, 0)).toBe("hsk2-w001");
    expect(wordId(4, 123)).toBe("hsk4-w124");
  });
});

describe("bo du lieu HSK", () => {
  it("co du 734 tu va phan bo theo cap", () => {
    expect(allWords).toHaveLength(734);
    expect(getWords(1)).toHaveLength(190);
    expect(getWords(2)).toHaveLength(167);
    expect(getWords(3)).toHaveLength(181);
    expect(getWords(4)).toHaveLength(196);
  });

  it("id la duy nhat toan bo du lieu", () => {
    const ids = new Set(allWords.map((w) => w.id));
    expect(ids.size).toBe(allWords.length);
  });

  it("khong co tu trung trong cung cap", () => {
    for (const level of [1, 2, 3, 4] as const) {
      const zh = getWords(level).map((w) => w.zh);
      expect(new Set(zh).size).toBe(zh.length);
    }
  });

  it("pyPlain va tone luon khop pinyin goc", () => {
    for (const w of allWords) {
      expect(w.pyPlain).toBe(stripTones(w.py));
      expect(w.tone).toBe(detectTone(w.py));
    }
  });

  it("moi tu deu co pinyin va nghia", () => {
    for (const w of allWords) {
      expect(w.py.length).toBeGreaterThan(0);
      expect(w.vi.length).toBeGreaterThan(0);
      expect(w.zh.length).toBeGreaterThan(0);
    }
  });

  it("tim kiem pinyin khong dau co khoang trang", () => {
    const found = searchWords("ni hao");
    expect(found.some((w) => w.zh === "你好")).toBe(true);
    const found2 = searchWords("nihao");
    expect(found2.some((w) => w.zh === "你好")).toBe(true);
  });

  it("viPlain khop nghia tieng Viet bo dau", () => {
    for (const w of allWords) {
      expect(w.viPlain).toBe(flattenVietnamese(w.vi));
      expect(w.viPlain).not.toContain(" ");
    }
  });

  it("tim kiem nghia tieng Viet khong dau", () => {
    const found = searchWords("duong");
    expect(found.some((w) => w.zh === "路")).toBe(true);
    const found2 = searchWords("đường");
    expect(found2.some((w) => w.zh === "路")).toBe(true);
  });

  it("tim kiem chu Han bo qua khoang trang thua", () => {
    const found = searchWords(" 你好 ");
    expect(found.some((w) => w.zh === "你好")).toBe(true);
  });

  it("du lieu phu tro khac", () => {
    expect(allSentences).toHaveLength(121);
    expect(allGrammarPoints).toHaveLength(40);
    expect(allScenarios).toHaveLength(17);
  });

  it("moi kich ban deu co phan mo vai va cau goi y tra loi", () => {
    for (const s of allScenarios) {
      expect(s.opening.zh.length).toBeGreaterThan(0);
      expect(s.lines.length).toBeGreaterThan(0);
      expect(s.suggestedReplies.length).toBeGreaterThan(0);
    }
  });
});
