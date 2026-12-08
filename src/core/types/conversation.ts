/**
 * Kieu du lieu cho kich ban hoi thoai (AI Roleplay).
 */

import type { HSKLevel } from "./hsk";

/** Vai tro nguoi noi trong kich ban. */
export type DialogueRole = "ai" | "user";

/** Mot luoi thoai. */
export interface DialogueLine {
  id: string;
  role: DialogueRole;
  /** Chu Han. */
  zh: string;
  /** Pinyin co dau. */
  py: string;
  /** Nghia tieng Viet. */
  vi: string;
  /** Ghi chu ngan phap ngan gon (hien thi inline trong chat). */
  grammarNote?: string;
  /** Ghi chu tu vung. */
  vocabNote?: string;
}

/** Kieu giai thich cho cau goi y. */
export type HintKind = "grammar" | "vocab" | "culture" | "strategy";

/** Mot cau tra loi mau ngan gan. */
export interface SuggestedReply {
  zh: string;
  py: string;
  vi: string;
  /** Nhan tinh huong "dung de lam gi". */
  kind: HintKind;
}

/** Chu de kich ban. */
export type ScenarioTheme =
  | "intro"
  | "shopping"
  | "food"
  | "travel"
  | "work"
  | "family"
  | "health"
  | "study"
  | "city"
  | "phone";

/** Mot kich ban hoi thoai hoan chinh. */
export interface Scenario {
  id: string;
  /** Tieu de tieng Viet. */
  title: string;
  /** Tieu de tieng Trung. */
  titleZh: string;
  theme: ScenarioTheme;
  /** Cap HSK toi thieu de theo doi. */
  level: HSKLevel;
  /** Khoang cap HSK ma kich ban phu hop. */
  hskRange: [HSKLevel, HSKLevel];
  /** Mo ta ngan gon nganh. */
  description: string;
  /** Muc do: "co ban" | "trung binh" | "kho". */
  difficulty: "co ban" | "trung binh" | "kho";
  /** Thoi luong uoc tinh (phut). */
  estimatedMinutes: number;
  /** Mục tiêu luyện tập (tieng Viet). */
  goal: string;
  /** Tu vong trong ke (dung cho goi y). */
  keyWords: string[];
  /** Loi chao/mo dau cua nhan vien AI. */
  opening: DialogueLine;
  /** Cac luoi thoai mau (luon theo sau opening). */
  lines: DialogueLine[];
  /** Cau tra loi mau ngon ngan. */
  suggestedReplies: SuggestedReply[];
}

/** Cai dat hien thi pinyin / nghia. */
export interface DisplaySettings {
  showPinyin: boolean;
  showMeaning: boolean;
  /** TTS tu dong phat sau khi AI noi (co the tat). */
  autoSpeak: boolean;
}
