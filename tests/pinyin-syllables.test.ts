import { describe, expect, it } from "vitest";

import { splitPinyinSyllables } from "@/lib/pinyin_syllables";
import { buildTargetSyllables } from "@/core/scoring/target";

describe("splitPinyinSyllables", () => {
  it("tach pinyin viet gon theo kieu tu dien", () => {
    expect(splitPinyinSyllables("wǒmen", 2)).toEqual(["wǒ", "men"]);
    expect(splitPinyinSyllables("xuéshēng", 2)).toEqual(["xué", "shēng"]);
    expect(splitPinyinSyllables("míngzi", 2)).toEqual(["míng", "zi"]);
    expect(splitPinyinSyllables("duōshaoqián", 3)).toEqual(["duō", "shao", "qián"]);
    expect(splitPinyinSyllables("Duìbuqǐ", 3)).toEqual(["Duì", "bu", "qǐ"]);
  });

  it("tach duoc cau co dau cach va dau phay", () => {
    expect(splitPinyinSyllables("Nǐ hǎo, wǒ jiào Lín Měi.", 6)).toEqual([
      "Nǐ",
      "hǎo",
      "wǒ",
      "jiào",
      "Lín",
      "Měi",
    ]);
    expect(splitPinyinSyllables("hǎo, nǐ?", 2)).toEqual(["hǎo", "nǐ"]);
  });

  it("giu nguyen dau thanh trong ket qua", () => {
    const parts = splitPinyinSyllables("Zhèngzài gōngzuò", 4);
    expect(parts).toHaveLength(4);
    expect(parts[0]).toBe("Zhèng");
    expect(parts[3]).toBe("zuò");
  });

  it("khong can so am tiet thi dung cach ghep dai nhat", () => {
    expect(splitPinyinSyllables("wǒmen")).toEqual(["wǒ", "men"]);
    expect(splitPinyinSyllables("xian")).toEqual(["xian"]);
  });

  it("chuoi rong -> khong co am tiet", () => {
    expect(splitPinyinSyllables("")).toEqual([]);
    expect(splitPinyinSyllables("   ")).toEqual([]);
    expect(splitPinyinSyllables("?!")).toEqual([]);
  });
});

describe("buildTargetSyllables", () => {
  it("ghep dung 1 chu Han = 1 am tiet", () => {
    const t = buildTargetSyllables("你好，我叫林美。", "Nǐ hǎo, wǒ jiào Lín Měi.");
    expect(t).toHaveLength(6);
    expect(t.map((x) => x.zh).join("")).toBe("你好我叫林美");
    expect(t.map((x) => x.py)).toEqual(["Nǐ", "hǎo", "wǒ", "jiào", "Lín", "Měi"]);
  });

  it("tach duoc pinyin gon va gan dung thanh dieu", () => {
    const t = buildTargetSyllables("我们", "wǒmen");
    expect(t).toHaveLength(2);
    expect(t[0].zh).toBe("我");
    expect(t[1].zh).toBe("们");
    expect(t[0].tone).toBe(3);
    expect(t[1].tone).toBe(0); // "men" la thanh nhe
    expect(t[0].plain).toBe("wo");
    expect(t[1].plain).toBe("men");
  });
});
