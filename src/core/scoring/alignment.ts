/**
 * Can chinh am tiet giua cau chuan va cau nguoi dung noi.
 *
 * Dung dynamic programming theo dang Needleman-Wunsch:
 * - Chi phi khop 1-1: moi am tiet chuan chi ghep voi toi da mot am tiet
 *   nhan dien va nguoc lai.
 * - Am tiet bi bo qua giu -1, do duoc bao cao la bo sot / thua am tiet.
 *
 * DTW thuan (cho phep ghep 1-n) se gan mot am tiet nhan dien cho nhieu am
 * tiet chuan, lam sai loi bo sot va che mat loi thua am tiet — vi vay o day
 * dung recurrence co phat bo sot ro rang.
 */

import { detectTone, similarity, stripTones } from "@/lib/pinyin";
import { splitPinyinSyllables } from "@/lib/pinyin_syllables";
import type { SandhiRule } from "./sandhi";

/** Mot am tiet cua cau chuan. */
export interface TargetSyllable {
  index: number;
  /** Chu Han tuong ung. */
  zh: string;
  /** Pinyin co dau. */
  py: string;
  /** Pinyin khong dau. */
  plain: string;
  /** Thanh dieu mong doi (1-4, 0 = thanh nhe), da tinh bien dieu. */
  tone: number;
  /** Thanh goc theo tu dien, chi co khi khac `tone` do bien dieu. */
  dictTone?: number;
  /** Luat bien dieu da ap dung (neu co). */
  sandhi?: SandhiRule;
}

/** Mot am tiet nhan dien duoc tu giong noi. */
export interface RecognizedSyllable {
  index: number;
  /** Chu Han hoac pinyin nhan duoc. */
  text: string;
  /** Chuoi da chuan hoa de so sanh. */
  plain: string;
}

/** Mot cap duoc can chinh. */
export interface AlignedPair {
  /** Chi so trong cau chuan (-1 neu khong co). */
  targetIndex: number;
  /** Chi so trong chuoi nhan dien (-1 neu khong co). */
  recognizedIndex: number;
  /** Chi phi can chinh (0 = trung khop). */
  cost: number;
}

export interface AlignmentResult {
  /** Cac cap duoc can chinh (chi gom cap khop 1-1). */
  pairs: AlignedPair[];
  /** Chi so cua chuoi nhan dien cho tung am tiet chuan (-1 neu bi bo sot). */
  targetToRecognized: number[];
  /** Chi so cua chuoi chuan cho tung am tiet nhan dien (-1 neu bi thua). */
  recognizedToTarget: number[];
}

/**
 * Chi phi khi bo qua mot am tiet o mot phia.
 * Gia tri 0.9: re hon mot cap sai hoan toan (chi phi 1.0) nhung dat hon mot cap
 * khop chinh xac (chi phi 0).
 */
export const GAP_PENALTY = 0.9;

/** Chi phi giua mot am tiet chuan va mot am tiet nhan dien. */
export function syllableCost(target: TargetSyllable, recognized: RecognizedSyllable): number {
  const sim = similarity(target.plain, recognized.plain);
  return 1 - sim;
}
/**
 * Can chinh hai chuoi am tiet theo dang 1-1.
 * @param targets Am tiet chuan
 * @param recognized Am tiet nhan dien
 */
export function alignSyllables(
  targets: TargetSyllable[],
  recognized: RecognizedSyllable[],
): AlignmentResult {
  const n = targets.length;
  const m = recognized.length;
  const targetToRecognized = new Array<number>(n).fill(-1);
  const recognizedToTarget = new Array<number>(m).fill(-1);

  if (!n || !m) {
    return { pairs: [], targetToRecognized, recognizedToTarget };
  }

  // Ma tran chi phi khop
  const cost: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      cost[i][j] = syllableCost(targets[i], recognized[j]);
    }
  }

  // dp[i][j] = chi phi toi thieu de can chinh i am tiet dau cua targets
  // voi j am tiet dau cua recognized
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const bt: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    dp[i][0] = i * GAP_PENALTY;
    bt[i][0] = 1;
  }
  for (let j = 1; j <= m; j++) {
    dp[0][j] = j * GAP_PENALTY;
    bt[0][j] = 2;
  }

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const diagonal = dp[i - 1][j - 1] + cost[i - 1][j - 1];
      const up = dp[i - 1][j] + GAP_PENALTY; // bo am tiet chuan
      const left = dp[i][j - 1] + GAP_PENALTY; // bo am tiet nhan dien
      const best = Math.min(diagonal, up, left);
      dp[i][j] = best;
      bt[i][j] = best === diagonal ? 0 : best === up ? 1 : 2;
    }
  }

  // Truyet nguoc de lay duong di
  const pairs: AlignedPair[] = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    const move = bt[i][j];
    if (move === 0) {
      pairs.push({
        targetIndex: i - 1,
        recognizedIndex: j - 1,
        cost: cost[i - 1][j - 1],
      });
      i--;
      j--;
    } else if (move === 1) {
      i--;
    } else {
      j--;
    }
  }
  pairs.reverse();

  // Ghep 1-1: moi am tiet chi dung mot lan
  for (const pair of pairs) {
    targetToRecognized[pair.targetIndex] = pair.recognizedIndex;
    recognizedToTarget[pair.recognizedIndex] = pair.targetIndex;
  }

  return { pairs, targetToRecognized, recognizedToTarget };
}

/**
 * Ten cu: giu lai de khong phai doi ma nguon goi hien co.
 * @deprecated Dung alignSyllables (cung hieu nghia, ro rang hon).
 */
export const dtwAlign = alignSyllables;

/**
 * Chuoi pinyin cua cau chuan tach thanh am tiet.
 * @param pinyin Pinyin co dau, cac am tiet cach nhau bang khoang trang
 */
export function parseTargetSyllables(
  zh: string,
  pinyin: string,
  tones: number[],
): TargetSyllable[] {
  const chars = [...zh].filter((c) => /[\u4e00-\u9fa5]/.test(c));
  const parts = splitPinyinSyllables(pinyin, chars.length);

  return parts.map((py, index) => ({
    index,
    zh: chars[index] ?? "",
    py,
    plain: stripTones(py).toLowerCase(),
    tone: tones[index] ?? detectTone(py),
  }));
}
