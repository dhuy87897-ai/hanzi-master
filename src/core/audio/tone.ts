/**
 * Phan loai thanh dieu tieng Trung (4 thanh + thanh nhe) tu duong cong cao do.
 *
 * Cach lam:
 *   1. Lay F0 cua am tiet, chuyen sang nua pham (semitone) so voi cao do
 *      trung vi cua ca cau (de doc lap voi giong nguoi noi).
 *   2. Resample duong cong ve 5 diem (dau, 1/4, giua, 3/4, cuoi).
 *   3. So khuong do voi 5 mau hinh thanh dieu.
 *   4. Ket hop them dau hieu ve cao do va do dai de tach thanh nhe.
 */

import type { AudioSyllable } from "./segment";

/** Nhan dien thanh dieu. 0 = thanh nhe (light tone). */
export type Tone = 0 | 1 | 2 | 3 | 4;

export interface ToneResult {
  /** Thanh duoc doan. */
  tone: Tone;
  /** Do tin cay 0..1. */
  confidence: number;
  /** Giai thich ngan gon tieng Viet. */
  reason: string;
  /** Duong cong chuan hoa (nua pham) de ve bieu do. */
  normalized: number[];
}

/** Mau hinh hinh dang duong cong (nua pham) cho tung thanh. */
const PROTOTYPES: Record<Exclude<Tone, 0>, number[]> = {
  // Thanh 1: ngang cao
  1: [0.2, 0.35, 0.2, 0.25, 0.2],
  // Thanh 2: lên
  2: [-2.2, -1.2, 0.2, 1.2, 2.2],
  // Thanh 3: trầm (lõm o giua)
  3: [0.6, -0.4, -1.4, -0.3, 0.7],
  // Thanh 4: ha
  4: [2.2, 1.2, -0.2, -1.2, -2.2],
};

/** Lay 5 diem dai dien cho duong cong. */
function resampleTo5(values: number[]): number[] {
  if (values.length === 0) return [0, 0, 0, 0, 0];
  if (values.length <= 5) {
    const out = [...values];
    while (out.length < 5) out.push(values[values.length - 1]);
    return out;
  }
  const out: number[] = [];
  for (let i = 0; i < 5; i++) {
    const pos = (i / 4) * (values.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(values.length - 1, lo + 1);
    const frac = pos - lo;
    out.push(values[lo] * (1 - frac) + values[hi] * frac);
  }
  return out;
}

/** RMSE giua hai duong cong da resample. */
function rmse(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum / a.length);
}

/**
 * Phan loai thanh dieu cua mot am tiet.
 * @param syllable Am tiet da tach (co duong cong F0)
 * @param contextMedianF0 F0 trung vi cua ca cau
 */
export function classifyTone(
  syllable: AudioSyllable,
  contextMedianF0: number,
): ToneResult {
  const { f0s, duration, energy } = syllable;

  if (f0s.length < 3) {
    return {
      tone: 0,
      confidence: 0.2,
      reason: "Âm tiết quá ngắn, chưa đủ dữ liệu để đo thanh điệu.",
      normalized: [],
    };
  }

  // 1. Chuan hoa ve nua pham
  const semitones = f0s.map((f) => 12 * Math.log2(f / (contextMedianF0 || f)));

  // 2. Resample va loai xu hướng (chi giu hinh dang)
  const points5 = resampleTo5(semitones);
  const mean = points5.reduce((a, b) => a + b, 0) / points5.length;
  const shape = points5.map((p) => p - mean);

  // 3. Do lech cao do trung binh so voi cao do trung vi ca cau
  const level = mean;

  // 4. Diem so voi cac mau hinh
  const scores: Record<Exclude<Tone, 0>, number> = {
    1: 1 / (1 + rmse(shape, PROTOTYPES[1])),
    2: 1 / (1 + rmse(shape, PROTOTYPES[2])),
    3: 1 / (1 + rmse(shape, PROTOTYPES[3])),
    4: 1 / (1 + rmse(shape, PROTOTYPES[4])),
  };

  // 5. Dau hieu thanh nhe: am tiet ngan + bien do nho
  const isShort = duration < 0.16;
  const isLowEnergy = energy < 0.35;

  let best: Exclude<Tone, 0> = 1;
  let bestScore = -1;
  for (const tone of [1, 2, 3, 4] as const) {
    const s = scores[tone];
    if (s > bestScore) {
      bestScore = s;
      best = tone;
    }
  }

  // Thanh nhe: uu tien khi am tiet ngan va khong co xu huong ro ret
  const flatness = Math.max(...shape) - Math.min(...shape);
  if (isShort && isLowEnergy && flatness < 2.2) {
    return {
      tone: 0,
      confidence: Math.min(0.85, 0.45 + (0.16 - duration) * 2),
      reason: "Âm tiết ngắn và nhẹ → thanh nhẹ (light tone).",
      normalized: semitones,
    };
  }

  // 6. Dieu chinh theo cao do: thanh 3 thuong thap, thanh 1/4 cao
  if (best === 1 && level < -1.2 && flatness < 1.6) {
    // Duong cong ngang nhung o vung thap -> co the la thanh 3 phat bien
    const dip = shape[2] - Math.min(...shape);
    if (dip < 0.8 && scores[3] > scores[1] * 0.75) {
      return {
        tone: 3,
        confidence: Math.min(0.9, scores[3]),
        reason: "Cao độ thấp và lõm nhẹ ở giữa → thanh trầm (3).",
        normalized: semitones,
      };
    }
  }

  const confidence = Math.max(0.25, Math.min(0.98, bestScore));

  const reasonMap: Record<Exclude<Tone, 0>, string> = {
    1: "Cao độ đi ngang → thanh ngang (1).",
    2: "Cao độ đi lên → thanh lên (2).",
    3: "Cao độ đi xuống rồi lên → thanh trầm (3).",
    4: "Cao độ đi xuống → thanh hạ (4).",
  };

  return {
    tone: best,
    confidence,
    reason: reasonMap[best],
    normalized: semitones,
  };
}

/**
 * Doan thanh dieu cho ca mot am tiet (tiet - noi 2 am tiet lai trong mot toan tu
 * tieng Trung, thanh dieu thuoc ve toan tu chu khong phai tung am tiet).
 */
export function classifyToneForWord(
  syllables: AudioSyllable[],
  contextMedianF0: number,
): ToneResult[] {
  return syllables.map((s) => classifyTone(s, contextMedianF0));
}

/** Chuoi ten thanh dieu de hien thi. */
export const TONE_LABELS: Record<Tone, string> = {
  0: "thanh nhẹ",
  1: "thanh ngang",
  2: "thanh lên",
  3: "thanh trầm",
  4: "thanh hạ",
};
