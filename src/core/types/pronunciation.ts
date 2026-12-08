/**
 * Kieu du lieu cho module nhan dien giong noi & cham phat am.
 */

/** Ket qua cham diem cho tung am tiet (1 chu Han = 1 am tiet). */
export type SyllableVerdict = "correct" | "close" | "wrong" | "missed" | "extra";

/** Chi tiet 1 am tiet. */
export interface SyllableScore {
  /** Index cua am tiet trong chuoi dich. */
  index: number;
  /** Chu Han tuong ung. */
  zh: string;
  /** Pinyin dich. */
  py: string;
  /** Pinyin nguoi dung noi (co the rong). */
  spokenPy: string;
  /** Ket luan. */
  verdict: SyllableVerdict;
  /** Diem 0..100 cho am tiet nay. */
  score: number;
  /** Thanh điệu mong doi: 1,2,3,4,0 (nhe). */
  expectedTone: number;
  /** Thanh điệu do duoc tu giong noi. */
  detectedTone: number | null;
  /** Do chinh xac cao do 0..100. */
  pitchScore: number;
  /** Loi sai cu the (vd: "Doc thanh 2 thanh thanh 4"). */
  issue?: string;
}

/** Ket qua cham tong the. */
export interface PronunciationResult {
  /** Cau chuan. */
  target: string;
  /** Chuoi ASR nhan duoc. */
  transcript: string;
  /** Do chinh xac tong the 0..100. */
  overallScore: number;
  /** Diem do phu am (chu Han) 0..100. */
  accuracyScore: number;
  /** Diem do trong 0..100. */
  fluencyScore: number;
  /** Diem phat am thanh dieu 0..100. */
  toneScore: number;
  /** Chi tiet tung am tiet. */
  syllables: SyllableScore[];
  /** Loi sai duoc sap xep theo muc do. */
  issues: string[];
  /** Loi goi y sua chua (tieng Viet). */
  tips: string[];
  /** Ghi chu them ve phuong phap cham (vi du: ASR khong kha dung). */
  notes?: string[];
  /** Duong cong cao do (F0) theo thoi gian, dung de ve bieu do. */
  pitchContour: PitchPoint[];
  /** Nguon phan tich. */
  engine: "web-speech" | "whisper" | "azure";
}

/** 1 diem tren duong cong cao do. */
export interface PitchPoint {
  /** Thoi gian (giay) tu dau ban ghi. */
  t: number;
  /** Tan so co ban (Hz), null khi khong tim thay chu ky. */
  f0: number | null;
  /** Bien do chuan hoa 0..1. */
  energy: number;
  /** Ranh gioi am tiet (giay). */
  syllableIndex?: number;
}

/** Trang thai ghi am. */
export type RecorderStatus = "idle" | "requesting" | "recording" | "processing" | "error";

/** Ket qua ghi am. */
export interface RecordingResult {
  /** AudioBlob. */
  blob: Blob;
  /** Duong dan URL tam thoi de phat lai. */
  url: string;
  /** Thoi luong (giay). */
  duration: number;
  /** Du lieu PCM mono 16kHz (Float32 -> Int16) de gui len server (neu can). */
  pcm?: Int16Array;
  /** Tan so mau thuoc. */
  sampleRate: number;
}
