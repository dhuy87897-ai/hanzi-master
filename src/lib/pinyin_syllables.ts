/**
 * Tach chuoi pinyin thanh cac am tiet.
 *
 * Du lieu HSK viet pinyin theo kieu tu dien: "wǒmen", "xuéshēng", "míngzi" —
 * moi tu lai mot hay nhieu am tiet khong tach ra bang khoang trang. Neu dem
 * am tiet theo dau cach, cau se lech so am tiet voi so chu Han va phong lab
 * phat am se ghep sai chu.
 *
 * Ham nay tach pinyin theo luat tieng Trung: mot am tiet = mot chu Han.
 * Neu biet truoc so chu Han, ham dung tham so `expectedCount` de tim cach
 * tach co du so am tiet (DP dua tren bang danh sach am tiet hop le).
 */

import { toPlainChar } from "./pinyin";

/** Danh sach am tiet pinyin hop le (khong dau). */
const SYLLABLE_TEXT = [
  "a ai an ang ao e o ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai",
  "can cang cao ce cen ceng cha chai chan chang chao che chen cheng chi chong chou chu chua",
  "chuai chuan chuang chui chun ci cong cou cu cuan cui cun cuo da dai dan dang dao de dei",
  "den deng di dia dian diao die ding diu dong dou du duan dui dun duo en eng er fa fan",
  "fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai",
  "guan guang gui gun guo ha hai han hang hao he hei hen heng hong hou hu hua huai huan",
  "huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun ka kai",
  "kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai lan lang",
  "lao le lei len leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo",
  "ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu na nai nan nang",
  "nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nü nüe pa",
  "pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia qian qiang qiao",
  "qie qin qing qiong qiu qu quan que qun ran rang rao re ren reng ri rong rou ru rua ruan",
  "rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng",
  "shi shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo ta",
  "tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan",
  "wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun ya",
  "yan yang yao ye yi yin ying yo yong you yu yuan yue yun za zai zan zang zao ze zei zen",
  "zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan",
  "zhuang zhui zhun zhuo zi zong zou zu zuan zui zun zuo",
].join(" ");

/** Tap hop dung de tra cuu nhanh. */
const SYLLABLE_SET = new Set<string>([
  ...SYLLABLE_TEXT.split(" ").filter(Boolean),
  // Dang viet tuong minh voi u-ve: lv, nve, jv ...
  "lv", "nv", "lve", "nve", "lvan", "nvan", "lvn", "nvn",
  "jv", "qv", "xv", "jve", "qve", "xve", "jvan", "qvan", "xvan", "jvn", "qvn", "xvn",
]);
/**
 * Mot doan chu pinyin lien tiep (khong co dau cach hay dau phay).
 */
interface PinyinRun {
  /** Chuoi chu thuong (khong dau thanh). */
  plain: string;
  /** Chi so cua tung ky tu trong chuoi goc. */
  indices: number[];
}

/**
 * Chuyen chuoi pinyin thanh cac doan chu cai lien tiep.
 * Dau cach, dau phay va dau hoi duoc bo qua (khong phai am tiet).
 */
function splitRuns(text: string): PinyinRun[] {
  const runs: PinyinRun[] = [];
  let plain = "";
  let indices: number[] = [];
  const lower = text.toLowerCase();

  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    const mapped = toPlainChar(ch);
    if (mapped !== ch) {
      plain += mapped;
      indices.push(i);
    } else if (ch >= "a" && ch <= "z") {
      plain += ch;
      indices.push(i);
    } else if (plain) {
      runs.push({ plain, indices });
      plain = "";
      indices = [];
    }
  }
  if (plain) runs.push({ plain, indices });
  return runs;
}

/**
 * Tach mot doan pinyin theo moi so am tiet.
 * @returns Map: so am tiet -> danh sach diem cat (moi diem la vi tri ket thuc am tiet).
 */
function segmentRun(run: PinyinRun): Map<number, number[][]> {
  const result = new Map<number, number[][]>();
  const n = run.plain.length;
  const memo = new Map<string, number[][] | null>();

  const solve = (pos: number, count: number): number[][] | null => {
    if (count === 0) return pos === n ? [[]] : null;
    if (pos >= n || count > n - pos) return null;

    const key = pos + ":" + count;
    const cached = memo.get(key);
    if (cached !== undefined) return cached;

    // Thu doan am tiet dai truoc de uu tien "xiang" thi "xi ang"
    for (let len = Math.min(6, n - pos); len >= 1; len--) {
      if (!SYLLABLE_SET.has(run.plain.slice(pos, pos + len))) continue;
      const rest = solve(pos + len, count - 1);
      if (rest) {
        // Moi phuong an cua rest deu duoc them diem cat hien tai vao dau
        const out = rest.map((r) => [pos + len, ...r]);
        memo.set(key, out);
        return out;
      }
    }

    memo.set(key, null);
    return null;
  };

  for (let count = 1; count <= n; count++) {
    const sol = solve(0, count);
    if (sol) result.set(count, sol);
  }
  return result;
}
/**
 * Tach chuoi pinyin thanh cac am tiet.
 *
 * @param pinyin Chuoi pinyin (co the viet gon nhu "wǒmen")
 * @param expectedCount So am tiet mong doi (thuong bang so chu Han). Neu biet,
 *   ham uu tien cach tach co du so am tiet do.
 * @returns Danh sach am tiet (giu nguyen dau thanh trong chuoi goc).
 */
export function splitPinyinSyllables(pinyin: string, expectedCount?: number): string[] {
  const source = pinyin.trim();
  if (!source) return [];

  const runs = splitRuns(source);
  if (!runs.length) return [];

  const perRun = runs.map(segmentRun);

  /** Lay chuoi goc cua mot am tiet theo toa do cua doan. */
  const slice = (run: PinyinRun, from: number, to: number): string => {
    const start = run.indices[from];
    const end = run.indices[to - 1] + 1;
    return source.slice(start, end);
  };
  // 1. Neu biet so am tiet mong doi: chon phan bo sao cho tong dung.
  if (expectedCount && expectedCount > 0) {
    const memo = new Map<string, number[] | null>();
    const solve = (i: number, remaining: number): number[] | null => {
      if (i === runs.length) return remaining === 0 ? [] : null;
      if (remaining < 0) return null;
      const key = i + ":" + remaining;
      const cached = memo.get(key);
      if (cached !== undefined) return cached;

      const counts = [...perRun[i].keys()].sort((a, b) => a - b);
      for (const c of counts) {
        if (c > remaining) continue;
        const rest = solve(i + 1, remaining - c);
        if (rest) {
          const out = [c, ...rest];
          memo.set(key, out);
          return out;
        }
      }

      memo.set(key, null);
      return null;
    };

    const plan = solve(0, expectedCount);
    if (plan) {
      const out: string[] = [];
      plan.forEach((count, i) => {
        const boundaries = perRun[i].get(count)?.[0] ?? [];
        let prev = 0;
        for (const b of boundaries) {
          out.push(slice(runs[i], prev, b));
          prev = b;
        }
      });
      return out;
    }
  }

  // 2. Khong ro so am tiet: uu tien it am tiet nhat (ghep theo tu dien).
  const out: string[] = [];
  perRun.forEach((counts, i) => {
    if (!counts.size) return;
    const best = [...counts.keys()].sort((a, b) => a - b)[0];
    const boundaries = counts.get(best)?.[0] ?? [];
    let prev = 0;
    for (const b of boundaries) {
      out.push(slice(runs[i], prev, b));
      prev = b;
    }
  });
  return out;
}
