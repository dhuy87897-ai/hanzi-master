/**
 * Schema du lieu HSK.
 *
 * De file du lieu gon va de doc, moi tu duoc viet dang tuple:
 *   [chu han, pinyin co dau, nghia tieng Viet, vai tro tu, ...]
 * va them 3 truong tuy chon cho vi du:
 *   [chu han, pinyin co dau, nghia tieng Viet, vai tro tu, exZh, exPy, exVi]
 *
 * File defineLevel() bien tuple thanh doi tuong HSKWord day du (ID, pinyin
 * khong dau, so thanh) de phan con nguoi dung khong phai viet lai thu cong.
 */

import type { HSKLevel, HSKWord, WordPOS } from "@/core/types";
import { detectTone, stripTones } from "@/lib/pinyin";
import { flattenVietnamese } from "@/lib/vietnamese";

/** Mot duong du lieu cua tu vung. */
export type WordTuple = [
  zh: string,
  py: string,
  vi: string,
  pos: WordPOS,
  exZh?: string,
  exPy?: string,
  exVi?: string,
];

/** Tao ID on dinh theo cap va thu tu: "hsk1-w001". */
export function wordId(level: HSKLevel, index: number): string {
  return `hsk${level}-w${String(index + 1).padStart(3, "0")}`;
}

/**
 * Bien danh sach tuple thanh danh sach HSKWord.
 * @param level Cap HSK cua danh sach.
 * @param rows  Cac duong du lieu tu.
 */
export function defineLevel(level: HSKLevel, rows: WordTuple[]): HSKWord[] {
  return rows.map((row, index) => {
    const [zh, py, vi, pos, exZh, exPy, exVi] = row;
    const word: HSKWord = {
      id: wordId(level, index),
      zh,
      py,
      pyPlain: stripTones(py),
      vi,
      viPlain: flattenVietnamese(vi),
      pos,
      level,
      tone: detectTone(py),
    };
    if (exZh && exPy && exVi) {
      word.example = { zh: exZh, py: exPy, vi: exVi };
    }
    return word;
  });
}
