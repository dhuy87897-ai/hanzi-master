/**
 * Tao danh sach am tiet chuan cho mot cau muc tieu.
 */

import { detectTone, stripTones } from "@/lib/pinyin";
import { splitPinyinSyllables } from "@/lib/pinyin_syllables";
import type { TargetSyllable } from "@/core/scoring/alignment";
import { applyToneSandhi } from "@/core/scoring/sandhi";

const HAN = /[一-龥]/;

/**
 * @param zh Chu Han cua cau
 * @param pinyin Pinyin co dau (co the viet gon nhu "wǒmen")
 */
export function buildTargetSyllables(zh: string, pinyin: string): TargetSyllable[] {
  const allChars = [...zh];
  const chars: string[] = [];
  /** phraseEnd[i]: sau chu Han thu i co dau cau / ky tu khac chu Han (hoac het cau). */
  const phraseEnd: boolean[] = [];
  allChars.forEach((c, pos) => {
    if (!HAN.test(c)) return;
    chars.push(c);
    const following = allChars[pos + 1];
    phraseEnd.push(following === undefined || !HAN.test(following));
  });

  // Pinyin trong du lieu duoc viet theo kieu tu dien nen phai tach am tiet
  // theo luat tieng Trung de ghep dung voi tung chu Han.
  const parts = splitPinyinSyllables(pinyin, chars.length);

  const base = parts.map((py, index) => ({
    index,
    zh: chars[index] ?? "",
    py,
    plain: stripTones(py).toLowerCase(),
    tone: detectTone(py),
  }));

  // Thanh can doc thuc te = thanh tu dien + bien dieu.
  const sandhi = applyToneSandhi(
    base.map((s, i) => ({ zh: s.zh, tone: s.tone, phraseEnd: phraseEnd[i] ?? true })),
  );

  return base.map((s, i) => {
    const { tone, rule } = sandhi[i];
    if (!rule || tone === s.tone) return s;
    return { ...s, tone, dictTone: s.tone, sandhi: rule };
  });
}
