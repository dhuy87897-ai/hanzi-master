/**
 * Phat am tieng Trung.
 *
 * - `speak()`: dung Web Speech Synthesis ngay trong trinh duyet.
 * - `speakAsync()`: uu tien TTS cua may chu (`/api/tts`), fallback ve Web Speech.
 *
 * Ho tro phat cham (rate 0.5) de nguoi hoc nghe ro.
 */

export interface SpeakOptions {
  /** Toc do phat (0.5 = cham, 1 = binh thuong). */
  rate?: number;
  /** Cao do (pitch) 0..2. */
  pitch?: number;
  /** Ngon ngu, mac dinh zh-CN. */
  lang?: string;
  /** Giong duoc chon thu cong. */
  voice?: SpeechSynthesisVoice | null;
  /** Goi khi bat dau phat (de giao dien danh dau nut loa). */
  onStart?: () => void;
  /** Goi khi phat xong, bi huy hoac loi (de giao dien tat danh dau). */
  onEnd?: () => void;
}

/** Kiem tra trinh duyet ho tro SpeechSynthesis khong. */
export function isTtsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Lay danh sach giong tieng Trung. */
export function listChineseVoices(): SpeechSynthesisVoice[] {
  if (!isTtsSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  return voices.filter((v) => v.lang?.toLowerCase().startsWith("zh"));
}

/**
 * Cho doi giong tieng Trung. Neu thiet bi khong co giong zh,
 * ham tra ve null va viec phat se dung giong mac dinh cua he thong.
 */
export function pickChineseVoice(preferredLang = "zh-CN"): SpeechSynthesisVoice | null {
  const voices = listChineseVoices();
  if (!voices.length) return null;
  return (
    voices.find((v) => v.lang.toLowerCase() === preferredLang.toLowerCase()) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("zh-cn")) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("zh")) ??
    voices[0]
  );
}

/**
 * Phat mot doan tieng Trung.
 * @returns true neu lenh phat da duoc gui.
 */
export function speak(text: string, options: SpeakOptions = {}): boolean {
  if (!isTtsSupported() || !text.trim()) return false;

  const { rate = 1, pitch = 1, lang = "zh-CN", voice = null } = options;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = rate;
  utterance.pitch = pitch;
  const chosen = voice ?? pickChineseVoice(lang);
  if (chosen) utterance.voice = chosen;

  // Thong bao trang thai phat cho giao dien (nut loa sang khi dang doc).
  // "cancel()" o tren se lam onend cua phat truoc chay -> giao dien bo danh dau dung.
  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onEnd?.();

  window.speechSynthesis.speak(utterance);
  return true;
}

/** Audio dang phat tu may chu (TTS server). */
let currentServerAudio: HTMLAudioElement | null = null;

/** Callback ket thuc cua audio dang phat, de giao dien tat danh dau. */
let currentServerOnEnd: (() => void) | null = null;

/** Ket qua kiem tra may chu, giu lai trong phien de khong goi lai nhieu lan. */
let serverTtsAvailable: boolean | null = null;

/**
 * Kiem tra may chu co phat am (TTS) khong.
 * Chi kiem tra 1 lan roi giu ket qua.
 */
export async function isServerTtsAvailable(): Promise<boolean> {
  if (serverTtsAvailable !== null) return serverTtsAvailable;
  // Ban build tinh khong co may chu -> dung ngay Web Speech.
  if (process.env.NEXT_PUBLIC_STATIC_ONLY === "1") return false;
  try {
    const res = await fetch("/api/tts", { method: "GET" });
    if (!res.ok) {
      serverTtsAvailable = false;
      return false;
    }
    const data = (await res.json()) as { available?: boolean };
    serverTtsAvailable = Boolean(data.available);
  } catch {
    serverTtsAvailable = false;
  }
  return serverTtsAvailable;
}

/** Dung phat ngay lap tuc (ca Web Speech va audio tu may chu). */
export function stopSpeaking(): void {
  if (isTtsSupported()) window.speechSynthesis.cancel();
  if (currentServerAudio) {
    currentServerAudio.pause();
    currentServerAudio.currentTime = 0;
    currentServerAudio = null;
    currentServerOnEnd?.();
    currentServerOnEnd = null;
  }
}

/**
 * Phat mot doan tieng Trung.
 *
 * Thu tu uu tien:
 *  1. TTS cua may chu (`/api/tts`) — giong nhat tren moi thiet bi.
 *  2. Web Speech API — luon co san, dung khi khong co khoa API.
 *
 * @returns true neu da phat thanh cong.
 */
export async function speakAsync(text: string, options: SpeakOptions = {}): Promise<boolean> {
  const clean = text.trim();
  if (!clean) return false;

  const { rate = 1 } = options;

  if (await isServerTtsAvailable()) {
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, speed: rate }),
      });
      if (res.ok) {
        const blob = await res.blob();
        if (blob.size > 0) {
          stopSpeaking();
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          currentServerAudio = audio;
          currentServerOnEnd = options.onEnd ?? null;
          audio.addEventListener("ended", () => {
            URL.revokeObjectURL(url);
            if (currentServerAudio === audio) currentServerAudio = null;
            currentServerOnEnd?.();
            currentServerOnEnd = null;
          });
          audio.addEventListener("error", () => {
            currentServerOnEnd?.();
            currentServerOnEnd = null;
          });
          await audio.play();
          options.onStart?.();
          return true;
        }
      }
    } catch {
      // Roi xuong Web Speech neu may chu hoac trinh duyet khong phat duoc.
    }
  }

  return speak(clean, options);
}

/**
 * Cho giong tai san (mac dinh cho tieng Trung).
 * @param onReady Goi khi danh sach giong da san sang.
 */
export function preloadVoices(onReady?: () => void): void {
  if (!isTtsSupported()) return;
  const attempt = () => {
    if (window.speechSynthesis.getVoices().length) {
      onReady?.();
    }
  };
  attempt();
  window.speechSynthesis.addEventListener("voiceschanged", attempt);
}
