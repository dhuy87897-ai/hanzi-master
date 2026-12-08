import { describe, expect, it } from "vitest";

import { detectTone, levenshtein, similarity, splitSyllable, stripTones } from "@/lib/pinyin";

describe("stripTones", () => {
  it("bo dau thanh va khoang trang (khoa so sanh gon)", () => {
    expect(stripTones("nǐ hǎo")).toBe("nihao");
    expect(stripTones("Zhōngguó")).toBe("zhongguo");
    expect(stripTones("lǜ")).toBe("lv");
    expect(stripTones("ma")).toBe("ma");
  });

  it("giu nguyen chu khong phai pinyin", () => {
    expect(stripTones("你好")).toBe("你好");
  });
});

describe("splitSyllable", () => {
  it("tach theo khoang trang va bo rong", () => {
    expect(splitSyllable("  nǐ  hǎo  ")).toEqual(["nǐ", "hǎo"]);
    expect(splitSyllable("   ")).toEqual([]);
  });
});

describe("levenshtein", () => {
  it("tinh khoang cach sua doi toi thieu", () => {
    expect(levenshtein("kitten", "sitting")).toBe(3);
    expect(levenshtein("", "abc")).toBe(3);
    expect(levenshtein("abc", "abc")).toBe(0);
  });
});

describe("similarity", () => {
  it("hai chuoi giong nhau -> 1", () => {
    expect(similarity("nǐ hǎo", "ni hao")).toBe(1);
  });

  it("chuoi rong -> 1", () => {
    expect(similarity("", "")).toBe(1);
  });

  it("khac nhau -> giam dan", () => {
    const s = similarity("ni hao", "ni ha");
    expect(s).toBeGreaterThan(0);
    expect(s).toBeLessThan(1);
  });
});

describe("detectTone", () => {
  it("doc dung 4 thanh", () => {
    expect(detectTone("mā")).toBe(1);
    expect(detectTone("má")).toBe(2);
    expect(detectTone("mǎ")).toBe(3);
    expect(detectTone("mà")).toBe(4);
  });

  it("khong co dau thanh -> thanh nhe (quy uoc cua bo du lieu)", () => {
    expect(detectTone("de")).toBe(0);
    expect(detectTone("ma")).toBe(0);
    expect(detectTone("men")).toBe(0);
    expect(detectTone("nü")).toBe(0);
  });

  it("chu rong -> 0", () => {
    expect(detectTone("")).toBe(0);
  });
});
