/**
 * Kieu du lieu cho bo HSK 1-4.
 */

/** 4 cap HSK trong pham vi ung dung (nam trong HSK 1-4 nhung mo rong san cho HSK 4). */
export type HSKLevel = 1 | 2 | 3 | 4;

/** Vai tro tu (gom ca tu goc HSK nhung rut gon cho UI). */
export type WordPOS =
  | "noun"
  | "verb"
  | "adj"
  | "adv"
  | "num"
  | "measure"
  | "pron"
  | "prep"
  | "conj"
  | "particle"
  | "time"
  | "place"
  | "question"
  | "phrase"
  | "idiom";

/** Mot vi du dung trong the ghi nho (cau ngan, dung nhac nho). */
export interface WordExample {
  /** Chu Han. */
  zh: string;
  /** Pinyin co dau. */
  py: string;
  /** Nghia tieng Viet. */
  vi: string;
}

/** Mot tu vung trong bo HSK. */
export interface HSKWord {
  /** ID on dinh, vi du: "hsk1-w014". Dung cho SRS va thong ke. */
  id: string;
  /** Tu tieng Trung (chu Han). */
  zh: string;
  /** Pinyin co dau. */
  py: string;
  /** Pinyin khong dau - dung de so sanh voi ket qua ASR. */
  pyPlain: string;
  /** Nghia tieng Viet. */
  vi: string;
  /** Nghia tieng Viet bo dau va bo khoang trang - dung de tim kiem khong dau. */
  viPlain: string;
  /** Vai tro tu. */
  pos: WordPOS;
  /** Cap HSK. */
  level: HSKLevel;
  /** So thanh: 1,2,3,4 hoac 0 (thanh nhe). */
  tone: number;
  /** Vi du. */
  example?: WordExample;
  /** The nho (chu de, gia phong...). */
  tags?: string[];
}

/** Loai cau trong bai luyen nghe. */
export type SentenceType = "statement" | "question" | "imperative" | "dialogue";

/** Mot cau mau dung cho luyen nghe/dich. */
export interface HSKSentence {
  id: string;
  zh: string;
  py: string;
  vi: string;
  level: HSKLevel;
  type: SentenceType;
}

/** Diem ngan phap trong bai HSK. */
export interface GrammarPoint {
  id: string;
  level: HSKLevel;
  /** Ten diem ngan phap (tieng Viet). */
  title: string;
  /** Giai thich ngan gon. */
  explanation: string;
  /** Mau cau truc (vi du: "A + (V) + O"). */
  pattern?: string;
  /** Vi du minh hoa. */
  examples: WordExample[];
}
