import { describe, expect, it } from "vitest";

import { classifyTone, classifyToneForWord } from "@/core/audio/tone";
import type { AudioSyllable } from "@/core/audio/segment";

/** Duong cong F0 don viet theo nua pham, doi chieu voi mau hinh cua module. */
const PROTOTYPE_SEMITONES: Record<number, number[]> = {
  1: [0.2, 0.35, 0.2, 0.25, 0.2],
  2: [-2.2, -1.2, 0.2, 1.2, 2.2],
  3: [0.6, -0.4, -1.4, -0.3, 0.7],
  4: [2.2, 1.2, -0.2, -1.2, -2.2],
};

/** Tao am tiet gia lap tu mau hinh nua pham quanh F0 200 Hz. */
function makeSyllable(tone: number, base = 200): AudioSyllable {
  const f0s = PROTOTYPE_SEMITONES[tone].map((s) => base * Math.pow(2, s / 12));
  return {
    index: 0,
    start: 0,
    end: 0.3,
    medianF0: base,
    duration: 0.3,
    energy: 0.7,
    f0s,
  };
}

describe("classifyTone", () => {
  it("nhan dung thanh 1 (ngang)", () => {
    const r = classifyTone(makeSyllable(1), 200);
    expect(r.tone).toBe(1);
    expect(r.confidence).toBeGreaterThan(0.5);
  });

  it("nhan dung thanh 2 (len)", () => {
    expect(classifyTone(makeSyllable(2), 200).tone).toBe(2);
  });

  it("nhan dung thanh 3 (tram)", () => {
    expect(classifyTone(makeSyllable(3), 200).tone).toBe(3);
  });

  it("nhan dung thanh 4 (ha)", () => {
    expect(classifyTone(makeSyllable(4), 200).tone).toBe(4);
  });

  it("am tiet ngan + nhe -> thanh nhe (0)", () => {
    const s = makeSyllable(1);
    const light: AudioSyllable = { ...s, duration: 0.1, energy: 0.2, f0s: [200, 200, 200] };
    const r = classifyTone(light, 200);
    expect(r.tone).toBe(0);
    expect(r.reason).toContain("nhẹ");
  });

  it("am tiet qua ngan -> khong do duoc, tin cay thap", () => {
    const s: AudioSyllable = { ...makeSyllable(1), f0s: [200, 200] };
    const r = classifyTone(s, 200);
    expect(r.tone).toBe(0);
    expect(r.confidence).toBeLessThan(0.3);
  });

  it("khong phu thuoc cao do goc (cung hinh dang, cao do khac)", () => {
    expect(classifyTone(makeSyllable(2, 320), 320).tone).toBe(2);
  });
});

describe("classifyToneForWord", () => {
  it("do nhieu am tiet theo thu tu", () => {
    const a = makeSyllable(1);
    const b = makeSyllable(4);
    const res = classifyToneForWord([a, b], 200);
    expect(res).toHaveLength(2);
    expect(res[0].tone).toBe(1);
    expect(res[1].tone).toBe(4);
  });
});
