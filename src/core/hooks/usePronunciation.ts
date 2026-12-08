"use client";

/**
 * Hook dieu khien toan bo chuoi ghi am -> phan tich -> cham diem.
 *
 * Luong xu ly:
 *   1. Mo mic, bat dau ghi (MediaRecorder + AudioWorklet) va ASR song song.
 *   2. Khi dung: lay mau PCM -> resample 16 kHz -> trich F0 (YIN).
 *   3. Tach am tiet -> do thanh dieu theo tung am tiet.
 *   4. Can chinh am tiet giua cau chuan va ket qua ASR -> cham diem.
 */

import { useCallback, useRef, useState } from "react";

import type { PronunciationResult, RecorderStatus } from "@/core/types";
import { VoiceRecorder, prepareSamplesForAnalysis } from "@/core/audio/recorder";
import { int16ToFloat32, TARGET_SAMPLE_RATE } from "@/core/audio/resample";
import { analyzePitchTrack, framesToPitchPoints } from "@/core/audio/pitch";
import { segmentSyllables } from "@/core/audio/segment";
import {
  createLiveRecognizer,
  normalizeSyllable,
  splitTranscriptIntoSyllables,
  transcribeWithBestAvailable,
  type LiveRecognizer,
} from "@/core/speech/asr";
import { scorePronunciation } from "@/core/scoring/score";
import { buildTargetSyllables } from "@/core/scoring/target";

export interface PronunciationTarget {
  /** Chu Han cua cau. */
  zh: string;
  /** Pinyin co dau. */
  py: string;
}

export interface UsePronunciationResult {
  status: RecorderStatus;
  /** Ket qua cham cuoi cung. */
  result: PronunciationResult | null;
  /** Van ban nhan dien theo thoi gian thuc. */
  liveTranscript: string;
  /** Muc do am hien tai 0..1 (de ve dong ho). */
  level: number;
  /** Thoi gian da ghi (giay). */
  elapsed: number;
  error: string | null;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  cancel: () => void;
  reset: () => void;
}

export function usePronunciation(target: PronunciationTarget): UsePronunciationResult {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [level, setLevel] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<VoiceRecorder | null>(null);
  const recognizerRef = useRef<LiveRecognizer | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const levelOffRef = useRef<(() => void) | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const start = useCallback(async () => {
    setError(null);
    setResult(null);
    setLiveTranscript("");
    setElapsed(0);
    setStatus("requesting");

    try {
      const recorder = new VoiceRecorder();
      await recorder.start();
      recorderRef.current = recorder;

      levelOffRef.current = recorder.onLevel((value) => setLevel(value));

      const recognizer = createLiveRecognizer();
      if (recognizer) {
        recognizer.onresult = (r) => setLiveTranscript(r.transcript);
        recognizer.start("zh-CN");
      }
      recognizerRef.current = recognizer;

      setStatus("recording");
      clearTimer();
      timerRef.current = setInterval(() => setElapsed((e) => e + 0.1), 100);
    } catch (e) {
      setStatus("error");
      setError(
        e instanceof Error
          ? e.message
          : "Không thể truy cập microphone. Hãy kiểm tra quyền truy cập của trình duyệt.",
      );
    }
  }, [clearTimer]);

  const stop = useCallback(async () => {
    const recorder = recorderRef.current;
    if (!recorder) return;

    clearTimer();
    setStatus("processing");
    setLevel(0);

    try {
      const recording = await recorder.stop();
      recorderRef.current = null;
      levelOffRef.current?.();
      levelOffRef.current = null;

      const live = recognizerRef.current ? await recognizerRef.current.stop() : null;
      recognizerRef.current = null;

      const asr = await transcribeWithBestAvailable(live, recording.blob);
      setLiveTranscript(asr.transcript);

      // --- Phan tich cao do ---
      const raw = recording.pcm ? int16ToFloat32(recording.pcm) : new Float32Array(0);
      const samples = prepareSamplesForAnalysis(raw, recording.sampleRate);
      const frames = analyzePitchTrack(samples, { sampleRate: TARGET_SAMPLE_RATE });

      const targetSyllables = buildTargetSyllables(target.zh, target.py);
      const audioSyllables = segmentSyllables(frames, {
        expectedCount: targetSyllables.length,
      });

      const hasText = asr.transcript.trim().length > 0;
      const recognizedSyllables = hasText
        ? splitTranscriptIntoSyllables(asr.transcript).map((text, index) => ({
            index,
            text,
            plain: normalizeSyllable(text),
          }))
        : targetSyllables.map((t, index) => ({
            index,
            text: "",
            plain: t.plain,
          }));

      const scored = scorePronunciation({
        target: target.zh,
        targetSyllables,
        transcript: asr.transcript,
        recognizedSyllables,
        audioSyllables,
        pitchContour: framesToPitchPoints(frames),
        engine: asr.engine === "whisper" ? "whisper" : "web-speech",
        textAvailable: hasText,
      });

      setResult(scored);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Lỗi khi phân tích bản ghi.",
      );
    } finally {
      setStatus("idle");
    }
  }, [clearTimer, target.zh, target.py]);

  const cancel = useCallback(() => {
    clearTimer();
    recorderRef.current?.cancel();
    recorderRef.current = null;
    recognizerRef.current?.abort();
    recognizerRef.current = null;
    levelOffRef.current?.();
    levelOffRef.current = null;
    setLevel(0);
    setStatus("idle");
  }, [clearTimer]);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    setLiveTranscript("");
    setElapsed(0);
  }, []);

  return {
    status,
    result,
    liveTranscript,
    level,
    elapsed,
    error,
    start,
    stop,
    cancel,
    reset,
  };
}
