/**
 * Tinh diem phat am: gop ket qua ASR, phan tich cao do va thanh dieu.
 */

import type { PronunciationResult, SyllableScore, SyllableVerdict } from "@/core/types";
import type { AudioSyllable } from "@/core/audio/segment";
import type { PitchPoint } from "@/core/types";
import { classifyTone, type ToneResult } from "@/core/audio/tone";
import { similarity } from "@/lib/pinyin";
import { sandhiExplanation } from "./sandhi";
import {
  alignSyllables,
  type RecognizedSyllable,
  type TargetSyllable,
} from "./alignment";

export interface ScoreInput {
  /** Cau chuan (chu Han). */
  target: string;
  /** Am tiet chuan da tach. */
  targetSyllables: TargetSyllable[];
  /** Van ban nhan dien duoc. */
  transcript: string;
  /** Am tiet nhan dien (tu van ban nhan dien). */
  recognizedSyllables: RecognizedSyllable[];
  /** Am tiet tach tu tin hieu am, kem thanh dieu do duoc. */
  audioSyllables: AudioSyllable[];
  /** Duong cong cao do de ve bieu do. */
  pitchContour: PitchPoint[];
  /** Ten engine ASR. */
  engine: PronunciationResult["engine"];
  /** Van ban co nhan dien duoc khong? Neu false thi chi cham duoc thanh dieu. */
  textAvailable?: boolean;
}

/** Diem 0..100 theo do tuong dong pinyin. */
function accuracyFromSimilarity(sim: number): number {
  return Math.round(Math.max(0, Math.min(1, sim)) * 100);
}

/** Diem thanh dieu: 1 neu dung, 0.5 neu dung phan dinh, 0 neu sai. */
function toneSimilarity(expected: number, actual: number | null, dictTone?: number): number {
  if (actual === null) return 0;
  if (expected === actual) return 1;
  // Doc dung thanh goc nhung quen bien dieu: dung mot phan.
  if (dictTone !== undefined && actual === dictTone) return 0.5;
  // Thanh nhe linh hoat hon: doc thanh nhe sai cung bi chap nhan mot phan
  if (expected === 0) return 0.6;
  if (actual === 0) return 0.35;
  return 0;
}

/**
 * Tinh toan bo ket qua cham phat am.
 */
export function scorePronunciation(input: ScoreInput): PronunciationResult {
  const textAvailable = input.textAvailable !== false;
  const notes: string[] = [];
  const {
    target,
    targetSyllables,
    transcript,
    recognizedSyllables,
    audioSyllables,
    pitchContour,
    engine,
  } = input;

  const alignment = alignSyllables(targetSyllables, recognizedSyllables);

  // Ghep thanh dieu do duoc tu am thanh voi tung am tiet nhan dien
  const toneByRecognized = new Map<number, ToneResult>();
  if (audioSyllables.length && audioSyllables.length === recognizedSyllables.length) {
    const contextMedian = medianOf(audioSyllables.map((s) => s.medianF0));
    audioSyllables.forEach((audio, i) => {
      toneByRecognized.set(i, classifyTone(audio, contextMedian));
    });
  } else if (audioSyllables.length) {
    // So am tiet khac nhau: gan theo ty le thu tu phat am
    const contextMedian = medianOf(audioSyllables.map((s) => s.medianF0));
    audioSyllables.forEach((audio, i) => {
      const ratio = audioSyllables.length === 1 ? 0 : i / (audioSyllables.length - 1);
      const idx = Math.min(
        recognizedSyllables.length - 1,
        Math.round(ratio * Math.max(0, recognizedSyllables.length - 1)),
      );
      if (idx >= 0 && !toneByRecognized.has(idx)) {
        toneByRecognized.set(idx, classifyTone(audio, contextMedian));
      }
    });
  }

  const syllables: SyllableScore[] = [];
  const issues: string[] = [];
  const tips: string[] = [];

  let similaritySum = 0;
  let toneSum = 0;
  let matchedCount = 0;

  for (const t of targetSyllables) {
    const recIndex = alignment.targetToRecognized[t.index];
    const recognized = recIndex >= 0 ? recognizedSyllables[recIndex] : undefined;
    const toneResult = recIndex >= 0 ? toneByRecognized.get(recIndex) : undefined;
    const detectedTone = toneResult?.tone ?? null;
    const expectedTone = t.tone;

    if (!recognized) {
      syllables.push({
        index: t.index,
        zh: t.zh,
        py: t.py,
        spokenPy: "",
        verdict: "missed",
        score: 0,
        expectedTone,
        detectedTone,
        pitchScore: 0,
        issue: "Bo sot am tiet",
      });
      issues.push(`Bo sót âm tiết ${t.zh} (${t.py}).`);
      tips.push(`Bạn đã bỏ sót âm tiết “${t.zh}” — hãy đọc lại từ “${t.py}”.`);
      continue;
    }

    const sim = textAvailable ? similarity(t.plain, recognized.plain) : 1;
    const toneSim = toneSimilarity(expectedTone, detectedTone, t.dictTone);
    const pitchScore = Math.round(toneSim * 100);

    let verdict: SyllableVerdict;
    if (!textAvailable) {
      // Khong co van ban nhan dien: chi danh gia bang thanh dieu
      if (toneSim >= 0.99) verdict = "correct";
      else if (toneSim >= 0.5) verdict = "close";
      else verdict = "wrong";
    } else if (sim >= 0.95 && toneSim >= 0.99) verdict = "correct";
    else if (sim >= 0.6 && toneSim >= 0.5) verdict = "close";
    else if (sim >= 0.4) verdict = "close";
    else verdict = "wrong";

    const score = Math.round(accuracyFromSimilarity(sim) * 0.6 + pitchScore * 0.4);

    syllables.push({
      index: t.index,
      zh: t.zh,
      py: t.py,
      spokenPy: recognized.text,
      verdict,
      score,
      expectedTone,
      detectedTone,
      pitchScore,
    });

    if (textAvailable) similaritySum += sim;
    toneSum += toneSim;
    matchedCount++;

    // Ghi nhan loi chi tiet
    if (textAvailable && sim < 0.75) {
      const issue = `Doc sai “${t.zh}” (${t.py}) — nghe được “${recognized.text}”.`;
      syllables[syllables.length - 1].issue = issue;
      issues.push(issue);
      tips.push(`Âm tiết “${t.zh}” đọc chưa chuẩn — hãy nghe bản chuẩn rồi luyện lại từ “${t.py}”.`);
    }
    if (detectedTone !== null && expectedTone !== 0 && detectedTone !== expectedTone) {
      const issue = `Sai thanh điệu ở “${t.zh}”: cần thanh ${expectedTone}, bạn đọc thanh ${detectedTone}.`;
      syllables[syllables.length - 1].issue = issue;
      issues.push(issue);
      tips.push(
        t.sandhi && detectedTone === t.dictTone
          ? sandhiExplanation(t.sandhi, t.zh)
          : `“${t.zh}” đọc thanh ${expectedTone} — hãy nhấn mạnh thanh ${expectedTone} (${toneHint(expectedTone)}).`,
      );
    }
  }

  // Am tiet thua trong chuoi nhan dien
  for (let j = 0; j < recognizedSyllables.length; j++) {
    if (alignment.recognizedToTarget[j] === -1) {
      issues.push(`Thừa âm tiết “${recognizedSyllables[j].text}”.`);
      tips.push("Có âm tiết thừa — hãy đọc đúng số âm tiết của câu, không thêm âm tiết.");
    }
  }

  const toneScore = matchedCount ? Math.round((toneSum / matchedCount) * 100) : 0;
  const accuracyScore = !textAvailable
    ? toneScore
    : targetSyllables.length
      ? Math.round((similaritySum / targetSyllables.length) * 100)
      : 0;
  const completeness = targetSyllables.length
    ? Math.round((matchedCount / targetSyllables.length) * 100)
    : 0;

  // Do troi chay: so am tiet tren giay so voi moc 3.8 am tiet/giay
  const duration = audioSyllables.length
    ? audioSyllables[audioSyllables.length - 1].end - audioSyllables[0].start
    : 0;
  const rate = duration > 0 ? matchedCount / duration : 0;
  const rateScore = rate === 0 ? 0 : Math.round(Math.max(0, 1 - Math.abs(rate - 3.8) / 3.8) * 100);
  const fluencyScore = Math.round(rateScore * 0.5 + completeness * 0.5);

  if (!textAvailable) {
    notes.push(
      "Không nhận dạng được văn bản (trình duyệt chưa hỗ trợ Web Speech và chưa cấu hình Whisper/Azure) — điểm số chỉ dựa trên thanh điệu.",
    );
  }

  const overallScore = !textAvailable
    ? Math.round(toneScore * 0.7 + fluencyScore * 0.3)
    : Math.round(accuracyScore * 0.5 + toneScore * 0.3 + fluencyScore * 0.2);

  if (tips.length === 0) {
    tips.push("Phát âm rất tốt! Hãy thử nói nhanh hơn một chút để luyện phản xạ.");
  }

  return {
    target,
    transcript,
    overallScore,
    accuracyScore,
    fluencyScore,
    toneScore,
    syllables,
    issues,
    tips,
    notes,
    pitchContour,
    engine,
  };
}

/** Goi y mo ta cach nhan thanh. */
function toneHint(tone: number): string {
  switch (tone) {
    case 1:
      return "giữ cao độ ngang, không lên không xuống";
    case 2:
      return "bắt đầu thấp rồi đi lên";
    case 3:
      return "đi xuống sâu rồi bật lên";
    case 4:
      return "bắt đầu cao rồi đi xuống dứt khoát";
    default:
      return "đọc nhẹ và ngắn";
  }
}

/** Trung vi cua mot danh sach so. */
function medianOf(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
