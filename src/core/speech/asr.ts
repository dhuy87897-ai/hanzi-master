/**
 * Lop trich xep nhan dien giong noi (ASR) cho tieng Trung.
 *
 * Hai kieu giao dien:
 *  - LiveRecognizer: chay song song khi ghi am (Web Speech API).
 *  - transcribeBlob(): gom file audio roi gui len server (Whisper).
 *
 * UI chi dung qua ham transcribeWithBestAvailable() nen khong phu thuoc
 * vao engine cu the nao dang hoat dong.
 */

import { stripTones } from "@/lib/pinyin";

export interface AsrResult {
  /** Van ban nhan dien duoc. */
  transcript: string;
  /** Ten engine: "web-speech" | "whisper" | "none". */
  engine: string;
  /** Do tin cay 0..1 (neu co). */
  confidence?: number;
}

/** Bo nhan dien theo thoi gian thuc. */
export interface LiveRecognizer {
  /** Bat dau nhan dien. */
  start(lang?: string): void;
  /** Dung va tra ve ket qua cuoi cung. */
  stop(): Promise<AsrResult>;
  /** Huy, khong ghi nhan ket qua. */
  abort(): void;
  /** Goi khi co ket qua moi (de hien thi ngay). */
  onresult: ((result: AsrResult) => void) | null;
  /** Trang thai dang hoat dong. */
  readonly active: boolean;
}

/** Kiem tra trinh duyet co ho tro Web Speech API khong. */
export function isWebSpeechSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

/** Goc toi thieu cua doi tuong SpeechRecognition. */
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

/**
 * Tao bo nhan dien thoi gian thuc bang Web Speech API.
 * @returns null neu trinh duyet khong ho tro.
 */
export function createLiveRecognizer(): LiveRecognizer | null {
  if (!isWebSpeechSupported()) return null;

  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Recognition = (w.SpeechRecognition ?? w.webkitSpeechRecognition)!;

  let finalText = "";
  let active = false;

  const instance = new Recognition();
  instance.lang = "zh-CN";
  instance.continuous = true;
  instance.interimResults = true;
  instance.maxAlternatives = 1;

  const recognizer: LiveRecognizer = {
    onresult: null,
    get active() {
      return active;
    },
    start(lang = "zh-CN") {
      instance.lang = lang;
      finalText = "";
      active = true;
      instance.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const alt = result[0];
          if (!alt) continue;
          if (result.isFinal) {
            finalText += alt.transcript;
          } else {
            interim += alt.transcript;
          }
        }
        recognizer.onresult?.({
          transcript: (finalText + interim).trim(),
          engine: "web-speech",
        });
      };
      instance.onerror = () => {
        /* loi duoc xu ly o tang giao dien */
      };
      try {
        instance.start();
      } catch {
        active = false;
      }
    },
    stop() {
      return new Promise<AsrResult>((resolve) => {
        if (!active) {
          resolve({ transcript: "", engine: "web-speech" });
          return;
        }
        instance.onend = () => {
          active = false;
          resolve({ transcript: finalText.trim(), engine: "web-speech" });
        };
        try {
          instance.stop();
        } catch {
          active = false;
          resolve({ transcript: finalText.trim(), engine: "web-speech" });
        }
      });
    },
    abort() {
      active = false;
      try {
        instance.abort();
      } catch {
        /* bo qua */
      }
    },
  };

  return recognizer;
}

/**
 * Kiem tra may chu co san dich vu chuyen doi giong noi (Whisper) hay khong.
 * Ket qua duoc giu lai trong phien de khong goi lai nhieu lan.
 */
let serverAsrAvailable: boolean | null = null;

export async function isServerAsrAvailable(): Promise<boolean> {
  if (serverAsrAvailable !== null) return serverAsrAvailable;
  // Ban build tinh khong co may chu -> phan tich giong noi bang Web Audio.
  if (process.env.NEXT_PUBLIC_STATIC_ONLY === "1") return false;
  try {
    const res = await fetch("/api/transcribe", { method: "GET" });
    if (!res.ok) {
      serverAsrAvailable = false;
      return false;
    }
    const data = (await res.json()) as { available?: boolean };
    serverAsrAvailable = Boolean(data.available);
  } catch {
    serverAsrAvailable = false;
  }
  return serverAsrAvailable;
}

/**
 * Gom file audio roi gui len server de chuyen thanh van ban (Whisper).
 * @param blob Audio da ghi
 */
export async function transcribeBlob(blob: Blob): Promise<AsrResult> {
  // Khong gui len may chu khi chua cau hinh khoa: tiet kiem bang thong,
  // tranh loi 503 lam loang trong console.
  if (!(await isServerAsrAvailable())) {
    throw new Error(
      "Chua cau hinh khoa API de chuyen doi giong noi. He thong van cham duoc thanh dien bang Web Audio.",
    );
  }

  const form = new FormData();
  form.append("file", blob, "recording.webm");

  const res = await fetch("/api/transcribe", { method: "POST", body: form });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(detail || `May chu tra ve loi ${res.status}`);
  }
  const data = (await res.json()) as { text?: string };
  return { transcript: (data.text ?? "").trim(), engine: "whisper" };
}

/**
 * Chon engine tot nhat: uu tien ket qua Web Speech da co,
 * neu khong co thi goi server (Whisper).
 */
export async function transcribeWithBestAvailable(
  live: AsrResult | null,
  blob: Blob | null,
): Promise<AsrResult> {
  if (live && live.transcript.trim()) {
    return live;
  }
  if (blob && blob.size > 0) {
    try {
      return await transcribeBlob(blob);
    } catch {
      return { transcript: "", engine: "none" };
    }
  }
  return { transcript: "", engine: "none" };
}

/**
 * Tach van ban nhan dien thanh cac am tiet (chu Han hoac pinyin).
 * Neu la chu Han: moi chu = 1 am tiet.
 * Neu la pinyin: tach theo khoang trang.
 */
export function splitTranscriptIntoSyllables(transcript: string): string[] {
  const text = transcript.trim();
  if (!text) return [];

  // Chua chu Han -> tach pinyin theo khoang trang
  if (!/[\u4e00-\u9fa5]/.test(text)) {
    return text
      .split(/[\s,.!?]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // Co chu Han -> giu chu Han, tach cac token khac
  const parts = text.match(/[\u4e00-\u9fa5]|[a-zA-Z]+/g);
  return parts ?? [];
}

/** Chuan hoa chuoi am tiet de so sanh (bo dau, viet thuong). */
export function normalizeSyllable(syllable: string): string {
  return stripTones(syllable).toLowerCase();
}
