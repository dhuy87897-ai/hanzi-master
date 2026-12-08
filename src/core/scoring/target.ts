/**
 * Tao danh sach am tiet chuan cho mot cau muc tieu.
 */

import { detectTone, stripTones } from "@/lib/pinyin";
import { splitPinyinSyllables } from "@/lib/pinyin_syllables";
import type { TargetSyllable } from "@/core/scoring/alignment";

/**
 * @param zh Chu Han cua cau
 * @param pinyin Pinyin co dau (co the viet gon nhu "wǒmen")
 */
export function buildTargetSyllables(zh: string, pinyin: string): TargetSyllable[] {
  const chars = [...zh].filter((c) => /[\u4e00-\u9fa5]/.test(c));
  // Pinyin trong du lieu duoc viet theo kieu tu dien nen phai tach am tiet
  // theo luat tieng Trung de ghep dung voi tung chu Han.
  const parts = splitPinyinSyllables(pinyin, chars.length);

  return parts.map((py, index) => ({
    index,
    zh: chars[index] ?? "",
    py,
    plain: stripTones(py).toLowerCase(),
    tone: detectTone(py),
  }));
}
