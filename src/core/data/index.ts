/**
 * Diem truy cap du lieu dung chung cho toan bo ung dung.
 * Tu day, moi noi khong can import truc tiep vao tung file du lieu.
 */

import type { GrammarPoint, HSKLevel, HSKWord, HSKSentence } from "@/core/types";
import { stripTones } from "@/lib/pinyin";
import { flattenVietnamese } from "@/lib/vietnamese";
import level1 from "./hsk/level1";
import level2 from "./hsk/level2";
import level3 from "./hsk/level3";
import level4 from "./hsk/level4";
import { allGrammarPoints } from "./hsk/grammar";
import { allSentences } from "./hsk/sentences";
import { allScenarios } from "./conversations";

export * from "./conversations";

/** Toan bo tu vung theo cap. */
export const wordsByLevel: Record<HSKLevel, HSKWord[]> = {
  1: level1,
  2: level2,
  3: level3,
  4: level4,
};

/** Toan bo tu vung gop lai. */
export const allWords: HSKWord[] = [...level1, ...level2, ...level3, ...level4];

export { allGrammarPoints, allSentences, allScenarios };
export type { GrammarPoint, HSKSentence };

/** Lay tu vung theo cap HSK. */
export function getWords(level: HSKLevel): HSKWord[] {
  return wordsByLevel[level];
}

/**
 * Loc cac cap nang cao hon (vd: chon HSK 2 thi nhanh cao HSK 3, 4).
 * Dung cho che do "luyen them tu kho" cua bai hoi thoai.
 */
export function getWordsUpTo(level: HSKLevel): HSKWord[] {
  return allWords.filter((w) => w.level <= level);
}

/** Tim tu vung theo chu Han hoac pinyin khong dau. */
export function searchWords(query: string, pool: HSKWord[] = allWords): HSKWord[] {
  const q = query.trim().toLowerCase();
  if (!q) return pool;
  // Pinyin khong dau (bo dau thanh + bo khoang trang): "ni hao" -> "nihao".
  const plain = stripTones(q);
  // Nghia tieng Viet bo dau: "hoc" -> "hoc", "nuoc" -> "nuoc".
  const viQuery = flattenVietnamese(q);
  // Dung ban da cat khoang trang cho chu HHan, neu nguoi dung go "<chung> " se khong khop tu nao.
  const trimmed = query.trim();
  return pool.filter(
    (w) =>
      w.zh.includes(trimmed) ||
      w.py.toLowerCase().includes(q) ||
      w.pyPlain.includes(plain) ||
      w.vi.toLowerCase().includes(q) ||
      w.viPlain.includes(viQuery),
  );
}

/** Lay diem ngan phap theo cap. */
export function getGrammar(level: HSKLevel): GrammarPoint[] {
  return allGrammarPoints.filter((g) => g.level === level);
}

/** Thong ke nhanh: so tu moi cap. */
export function getLevelStats(): Array<{ level: HSKLevel; count: number; sentences: number; grammar: number }> {
  return ([1, 2, 3, 4] as HSKLevel[]).map((level) => ({
    level,
    count: wordsByLevel[level].length,
    sentences: allSentences.filter((s) => s.level === level).length,
    grammar: allGrammarPoints.filter((g) => g.level === level).length,
  }));
}
