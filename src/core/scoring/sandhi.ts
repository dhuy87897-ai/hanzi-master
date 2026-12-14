/**
 * Bien dieu (变调 / tone sandhi) cho cau chuan khi cham phat am.
 *
 * Pinyin trong du lieu viet theo thanh goc (tu dien), nhung nguoi ban xu
 * doc theo bien dieu. Neu cham theo thanh goc thi nguoi doc DUNG lai bi
 * bao sai (vi du 你好 doc la "ní hǎo"). Cac luat duoc ap dung:
 *
 *  1. Thanh 3 + thanh 3 -> thanh 2 + thanh 3.
 *     Chuoi nhieu thanh 3 lien tiep: moi am tiet tru am cuoi -> thanh 2
 *     (cach don gian hoa thuong dung khi day hoc; khong xet nhom nhip).
 *  2. 不 (bù) dung truoc thanh 4 -> thanh 2 (不是 búshì).
 *  3. 一 (yī):
 *     - truoc thanh 4 -> thanh 2 (一个 yí ge, 一下 yíxià)
 *     - truoc thanh 1/2/3 -> thanh 4 (一天 yìtiān)
 *     - giu thanh 1 khi dung cuoi cum, sau 第, sau mot chu so (十一, 二十一),
 *       hoac khi doc day so (一二三, so phong/so dien thoai).
 *     - 一百/一千/一万 van bien dieu (yìbǎi, yìqiān, yíwàn).
 *     - Gioi han: cac truong hop thu tu khong co 第 (一月, 一楼...) chua tach
 *       duoc -> se bi tinh la co bien dieu.
 *
 * Bien dieu khong vuot qua dau cau (dau phay, cham...).
 * Chi ap dung khi thanh trong du lieu dang la thanh goc: neu du lieu da viet
 * san "yí ge" hay "búcuò" thi giu nguyen, khong bien dieu hai lan.
 */

/** Thong tin toi thieu de tinh bien dieu cho mot am tiet. */
export interface SandhiInput {
  /** Chu Han. */
  zh: string;
  /** Thanh theo du lieu (1-4, 0 = thanh nhe). */
  tone: number;
  /** Am tiet nay ket thuc mot cum (sau no la dau cau / het cau). */
  phraseEnd: boolean;
}

/** Ly do bien dieu, de hien goi y cho nguoi hoc. */
export type SandhiRule = "third-tone" | "bu" | "yi";

export interface SandhiOutput {
  /** Thanh thuc te can doc. */
  tone: number;
  /** Luat da ap dung (undefined neu khong bien dieu). */
  rule?: SandhiRule;
}

/** Chu so dung truoc 一 -> 一 la hang don vi cua mot so (十一, 二十一, 一百零一). */
const NUMBER_BEFORE_YI = new Set([..."零一二三四五六七八九十百千万亿"]);
/** Chu so dung sau 一 -> dang doc day so (一二三, 一零一) -> giu thanh 1. */
const DIGIT_AFTER_YI = new Set([..."零一二三四五六七八九"]);

/** Tinh thanh sau bien dieu cho ca cau. Do dai dau ra = do dai dau vao. */
export function applyToneSandhi(syllables: SandhiInput[]): SandhiOutput[] {
  const out: SandhiOutput[] = syllables.map((s) => ({ tone: s.tone }));

  // Buoc 1: 一 va 不 (xet theo thanh GOC cua am tiet phia sau).
  for (let i = 0; i < syllables.length; i++) {
    const cur = syllables[i];
    const next = cur.phraseEnd ? undefined : syllables[i + 1];

    if (cur.zh === "不" && cur.tone === 4 && next?.tone === 4) {
      out[i] = { tone: 2, rule: "bu" };
      continue;
    }

    if (cur.zh === "一" && cur.tone === 1 && next) {
      const prev = i > 0 && !syllables[i - 1].phraseEnd ? syllables[i - 1] : undefined;
      const isOrdinalOrNumber =
        prev?.zh === "第" ||
        DIGIT_AFTER_YI.has(next.zh) ||
        (prev !== undefined && NUMBER_BEFORE_YI.has(prev.zh));
      if (isOrdinalOrNumber || next.tone === 0) continue;
      out[i] = next.tone === 4 ? { tone: 2, rule: "yi" } : { tone: 4, rule: "yi" };
    }
  }

  // Buoc 2: chuoi thanh 3 lien tiep trong cung mot cum -> tru am cuoi, doi thanh 2.
  let runStart = -1;
  for (let i = 0; i <= syllables.length; i++) {
    const isThird = i < syllables.length && out[i].tone === 3;
    if (isThird && runStart === -1) runStart = i;

    const runEnds = runStart !== -1 && (!isThird || syllables[i].phraseEnd);
    if (runEnds) {
      const last = isThird ? i : i - 1;
      for (let k = runStart; k < last; k++) out[k] = { tone: 2, rule: "third-tone" };
      runStart = -1;
    }
  }

  return out;
}

/** Giai thich ngan gon bien dieu bang tieng Viet. */
export function sandhiExplanation(rule: SandhiRule, zh: string): string {
  switch (rule) {
    case "third-tone":
      return `“${zh}” là thanh 3 nhưng đứng trước một thanh 3 khác nên đọc thành thanh 2 (biến điệu 3+3).`;
    case "bu":
      return `“不” đứng trước thanh 4 nên đọc là “bú” (thanh 2).`;
    case "yi":
      return `“一” đổi thanh theo âm phía sau: trước thanh 4 đọc “yí”, trước thanh 1/2/3 đọc “yì”.`;
  }
}
