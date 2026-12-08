/**
 * Tien ich xu ly pinyin.
 * - stripTones(): bo dau thanh de so sanh voi ket qua ASR (Web Speech / Whisper
 *   thuong tra ve pinyin khong dau hoac chu Han).
 * - splitSyllable(): tach 1 chu Han -> 1 am tiet (moi chu Han = 1 am tiet).
 * - similarity(): do tuong dong giua 2 chuoi pinyin khong dau (0..1).
 */

/** Bảng tra dấu thanh -> chuyen thanh ASCII. */
const TONE_MAP: Record<string, string> = {
  ā: "a", á: "a", ǎ: "a", à: "a",
  ē: "e", é: "e", ě: "e", è: "e", ê: "e",
  ī: "i", í: "i", ǐ: "i", ì: "i",
  ō: "o", ó: "o", ǒ: "o", ò: "o",
  ū: "u", ú: "u", ǔ: "u", ù: "u",
  ǖ: "v", ǘ: "v", ǚ: "v", ǜ: "v", ü: "v",
  ń: "n", ň: "n", ǹ: "n",
  ḿ: "m",
};

/**
 * Chuyen mot ky tu co dau thanh thanh ky tu chu thuong.
 * Dung khi can giu nguyen do dai chuoi (vd: tach am tiet pinyin).
 */
export function toPlainChar(ch: string): string {
  const lower = ch.toLowerCase();
  return TONE_MAP[lower] ?? lower;
}

/**
 * Chuyen pinyin co dau -> pinyin khong dau (vd: "nǐ hǎo" -> "nihao").
 *
 * Khoang trang cung bi bo di de tao mot "khoa so sanh" gon, dung cho
 * doi chieu voi ket qua ASR (Web Speech / Whisper) va khi tinh similarity().
 */
export function stripTones(pinyin: string): string {
  let out = "";
  for (const ch of pinyin.toLowerCase()) {
    out += TONE_MAP[ch] ?? ch;
  }
  return out.replace(/\s+/g, "").trim();
}

/** Tach pinyin thanh mot am tiet (bo dau cach). */
export function splitSyllable(pinyin: string): string[] {
  return pinyin
    .trim()
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** So sanh khoang cach Levenshtein giua hai chuoi. */
export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i, ...Array<number>(n).fill(0)];
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[n];
}

/** Do tuong dong 0..1 giua 2 chuoi pinyin khong dau. */
export function similarity(a: string, b: string): number {
  const x = stripTones(a);
  const y = stripTones(b);
  if (!x.length && !y.length) return 1;
  const dist = levenshtein(x, y);
  return Math.max(0, 1 - dist / Math.max(x.length, y.length));
}

/**
 * Tach chuoi tieng Viet co dau thanh -> so thanh (1,2,3,4,0 = thanh nhe).
 * Dung de gan nhanh cac am tiet tieng Trung theo so thanh trong pinyin.
 */
const TONE_BY_VOWEL: Record<string, number> = {
  ā: 1, á: 2, ǎ: 3, à: 4,
  ē: 1, é: 2, ě: 3, è: 4,
  ī: 1, í: 2, ǐ: 3, ì: 4,
  ō: 1, ó: 2, ǒ: 3, ò: 4,
  ū: 1, ú: 2, ǔ: 3, ù: 4,
  ǖ: 1, ǘ: 2, ǚ: 3, ǜ: 4,
};

/**
 * Doc so thanh tu 1 pinyin co dau.
 *
 * Quy tac trong bo du lieu HSK: pinyin luon ghi dau thanh cho cac am tiet
 * co thanh (ma, mā, má, mǎ, mà). Am tiet KHONG co dau thanh la thanh nhe
 * (de, le, ma, me, men, ge, xie...) — nen tra ve 0 chu khong phai 1 hay 4.
 */
export function detectTone(pinyin: string): number {
  const syl = pinyin.toLowerCase().replace(/[^a-züǖǘǚǜāáǎàēéěèīíǐìōóǒòūúǔù]/g, "");
  for (const ch of syl) {
    if (TONE_BY_VOWEL[ch]) return TONE_BY_VOWEL[ch];
  }
  // Khong co dau thanh -> thanh nhe
  return 0;
}
