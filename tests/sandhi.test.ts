import { describe, expect, it } from "vitest";

import { buildTargetSyllables } from "@/core/scoring/target";
import { scorePronunciation } from "@/core/scoring/score";
import type { AudioSyllable } from "@/core/audio/segment";

const tones = (zh: string, py: string) => buildTargetSyllables(zh, py).map((s) => s.tone);

describe("bien dieu thanh 3 + thanh 3", () => {
  it("你好 -> ní hǎo", () => {
    const t = buildTargetSyllables("你好", "nǐ hǎo");
    expect(t.map((s) => s.tone)).toEqual([2, 3]);
    expect(t[0].dictTone).toBe(3);
    expect(t[0].sandhi).toBe("third-tone");
    expect(t[1].dictTone).toBeUndefined();
  });

  it("chuoi 3 thanh 3: chi giu am cuoi", () => {
    expect(tones("我很好", "wǒ hěn hǎo")).toEqual([2, 2, 3]);
  });

  it("khong bien dieu qua dau cau", () => {
    expect(tones("你好，我叫林美。", "Nǐ hǎo, wǒ jiào Lín Měi.")).toEqual([2, 3, 3, 4, 2, 3]);
  });

  it("thanh 3 dung mot minh giu nguyen", () => {
    expect(tones("我们", "wǒmen")).toEqual([3, 0]);
  });
});

describe("bien dieu 不", () => {
  it("不是 -> bú shì", () => {
    expect(tones("不是", "bù shì")).toEqual([2, 4]);
  });
  it("不好 giu bù", () => {
    expect(tones("不好", "bù hǎo")).toEqual([4, 3]);
  });
  it("du lieu da viet san búcuò thi khong doi them", () => {
    const t = buildTargetSyllables("不错", "búcuò");
    expect(t.map((s) => s.tone)).toEqual([2, 4]);
    expect(t[0].sandhi).toBeUndefined();
  });
});

describe("bien dieu 一", () => {
  it("一个 -> yí gè", () => {
    expect(tones("一个", "yī gè")).toEqual([2, 4]);
  });
  it("一天 -> yì tiān", () => {
    expect(tones("一天", "yī tiān")).toEqual([4, 1]);
  });
  it("第一, 十一, 一二三 giu thanh 1 (so dem / thu tu)", () => {
    expect(tones("第一", "dì yī")).toEqual([4, 1]);
    expect(tones("十一个", "shí yī gè")).toEqual([2, 1, 4]);
    expect(tones("一二三", "yī èr sān")).toEqual([1, 4, 1]);
  });
  it("一百, 一万 van bien dieu", () => {
    expect(tones("一百", "yī bǎi")).toEqual([4, 3]);
    expect(tones("一万", "yī wàn")).toEqual([2, 4]);
  });
  it("一 cuoi cau giu thanh 1", () => {
    expect(tones("统一", "tǒng yī")).toEqual([3, 1]);
  });
  it("一 truoc thanh nhe giu thanh 1 (看一看 da viet yi)", () => {
    expect(tones("一个", "yī ge")).toEqual([1, 0]);
  });
});

describe("cham diem co tinh bien dieu", () => {
  const target = buildTargetSyllables("你好", "nǐ hǎo");
  const recognized = [
    { index: 0, text: "ni", plain: "ni" },
    { index: 1, text: "hao", plain: "hao" },
  ];

  /** Am tiet gia lap co duong cong F0 theo thanh mong muon. */
  const audio = (tone: 2 | 3, start: number, index: number): AudioSyllable => {
    const shapes = {
      2: [180, 190, 205, 220, 235, 250],
      3: [190, 170, 150, 145, 165, 195],
    };
    const f0s = shapes[tone];
    return {
      index,
      medianF0: [...f0s].sort((a, b) => a - b)[Math.floor(f0s.length / 2)],
      start,
      end: start + 0.3,
      duration: 0.3,
      energy: 0.8,
      f0s,
    };
  };

  const run = (firstTone: 2 | 3) =>
    scorePronunciation({
      target: "你好",
      targetSyllables: target,
      transcript: "你好",
      recognizedSyllables: recognized,
      audioSyllables: [audio(firstTone, 0, 0), audio(3, 0.35, 1)],
      pitchContour: [],
      engine: "web-speech",
    });

  it("doc ní hǎo (dung bien dieu) -> 你 dung thanh", () => {
    const r = run(2);
    expect(r.syllables[0].expectedTone).toBe(2);
    expect(r.syllables[0].detectedTone).toBe(2);
    expect(r.syllables[0].pitchScore).toBe(100);
  });

  it("doc nǐ hǎo (quen bien dieu) -> chi dung mot phan, co goi y bien dieu", () => {
    const r = run(3);
    expect(r.syllables[0].detectedTone).toBe(3);
    expect(r.syllables[0].pitchScore).toBe(50);
    expect(r.tips.some((tip) => tip.includes("biến điệu 3+3"))).toBe(true);
  });
});
