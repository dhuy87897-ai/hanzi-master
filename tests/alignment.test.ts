import { describe, expect, it } from "vitest";

import { dtwAlign, parseTargetSyllables, syllableCost } from "@/core/scoring/alignment";
import type { RecognizedSyllable, TargetSyllable } from "@/core/scoring/alignment";

const target = (index: number, zh: string, plain: string): TargetSyllable => ({
  index,
  zh,
  py: plain,
  plain,
  tone: 1,
});

const rec = (index: number, text: string, plain: string): RecognizedSyllable => ({
  index,
  text,
  plain,
});

describe("parseTargetSyllables", () => {
  it("tach pinyin va gan chu Han theo thu tu", () => {
    const t = parseTargetSyllables("你好世界", "nǐ hǎo shì jiè", [3, 3, 4, 4]);
    expect(t).toHaveLength(4);
    expect(t[0].zh).toBe("你");
    expect(t[1].zh).toBe("好");
    expect(t[3].zh).toBe("界");
    expect(t[0].plain).toBe("ni");
    expect(t[0].tone).toBe(3);
  });

  it("bo qua ky tu khong phai chu Han", () => {
    const t = parseTargetSyllables("你好", "nǐ hǎo", [3, 3]);
    expect(t.map((x) => x.zh)).toEqual(["你", "好"]);
  });
});

describe("syllableCost", () => {
  it("trung khop -> chi phi 0", () => {
    expect(syllableCost(target(0, "你", "ni"), rec(0, "你", "ni"))).toBe(0);
  });

  it("khac nhau -> chi phi lon hon 0", () => {
    expect(syllableCost(target(0, "你", "ni"), rec(0, "好", "hao"))).toBeGreaterThan(0);
  });
});

describe("dtwAlign", () => {
  it("chuoi giong het -> khop 1-1 theo thu tu", () => {
    const t = [target(0, "你", "ni"), target(1, "好", "hao")];
    const r = [rec(0, "你", "ni"), rec(1, "好", "hao")];
    const res = dtwAlign(t, r);
    expect(res.targetToRecognized).toEqual([0, 1]);
    expect(res.recognizedToTarget).toEqual([0, 1]);
    expect(res.pairs).toHaveLength(2);
  });

  it("thieu 1 am tiet -> phan do -1", () => {
    const t = [target(0, "你", "ni"), target(1, "好", "hao"), target(2, "吗", "ma")];
    const r = [rec(0, "你", "ni"), rec(1, "吗", "ma")];
    const res = dtwAlign(t, r);
    expect(res.targetToRecognized[1]).toBe(-1);
    expect(res.targetToRecognized[0]).toBe(0);
    expect(res.targetToRecognized[2]).toBe(1);
  });

  it("thua 1 am tiet -> phan do -1 o phia nhan dien", () => {
    const t = [target(0, "你", "ni")];
    const r = [rec(0, "你", "ni"), rec(1, "啊", "a")];
    const res = dtwAlign(t, r);
    expect(res.recognizedToTarget[1]).toBe(-1);
  });

  it("chuoi rong -> khong loi", () => {
    const res = dtwAlign([], [rec(0, "你", "ni")]);
    expect(res.pairs).toEqual([]);
    expect(res.targetToRecognized).toEqual([]);
  });

  it("doi chieu dung thu tu khi cac am tiet lap lai", () => {
    const t = [target(0, "好", "hao"), target(1, "好", "hao")];
    const r = [rec(0, "好", "hao"), rec(1, "好", "hao")];
    const res = dtwAlign(t, r);
    expect(res.targetToRecognized).toEqual([0, 1]);
  });
});
