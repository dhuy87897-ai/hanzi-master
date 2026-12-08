"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Shuffle, Volume2, Gauge, Sparkles } from "lucide-react";

import { RecordingPanel } from "./RecordingPanel";
import { SyllableScoreGrid } from "./SyllableScoreGrid";
import { ToneContourChart } from "./ToneContourChart";
import { FeedbackPanel } from "./FeedbackPanel";
import { StatTile, Surface, SectionTitle } from "@/components/ui/Surface";
import { usePronunciation } from "@/core/hooks/usePronunciation";
import { allSentences } from "@/core/data";
import type { HSKSentence } from "@/core/types";
import { speakAsync } from "@/core/speech/tts";
import { cn } from "@/lib/utils";

const LEVELS = [1, 2, 3, 4] as const;

/**
 * Phong lab luyen phat am: chon cau, nghe chuan, ghi am, xem diem chi tiet.
 */
export function PronunciationLab() {
  const [level, setLevel] = useState<(typeof LEVELS)[number]>(1);
  const [index, setIndex] = useState(0);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);

  const sentences = useMemo(
    () => allSentences.filter((s) => s.level === level),
    [level],
  );

  const current: HSKSentence = sentences[Math.min(index, sentences.length - 1)];

  const hook = usePronunciation({ zh: current?.zh ?? "", py: current?.py ?? "" });

  function pickLevel(next: (typeof LEVELS)[number]) {
    setLevel(next);
    setIndex(0);
    hook.reset();
  }

  function nextSentence() {
    setIndex((i) => (i + 1) % sentences.length);
    hook.reset();
  }

  function shuffleSentence() {
    setIndex(() => Math.floor(Math.random() * sentences.length));
    hook.reset();
  }

  const result = hook.result;

  return (
    <div className="space-y-5">
      {/* Chon cau luyen */}
      <Surface className="!p-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-ink-100 px-4 py-3">
          {LEVELS.map((l) => (
            <button
              key={l}
              onClick={() => pickLevel(l)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                level === l
                  ? "bg-brand-500 text-white"
                  : "bg-ink-50 text-ink-500 hover:bg-ink-100",
              )}
            >
              HSK {l}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setShowPinyin((v) => !v)}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                showPinyin ? "bg-brand-50 text-brand-700" : "bg-ink-50 text-ink-500",
              )}
            >
              Pinyin: {showPinyin ? "Bật" : "Tắt"}
            </button>
            <button
              onClick={() => setShowMeaning((v) => !v)}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                showMeaning ? "bg-brand-50 text-brand-700" : "bg-ink-50 text-ink-500",
              )}
            >
              Nghĩa: {showMeaning ? "Bật" : "Tắt"}
            </button>
          </div>
        </div>

        <div className="px-5 py-6 text-center">
          <p className="hanzi text-3xl font-medium leading-snug text-ink-900">{current?.zh}</p>
          {showPinyin ? (
            <p className="pinyin mt-1 text-base font-medium text-brand-600">{current?.py}</p>
          ) : null}
          {showMeaning ? (
            <p className="mt-1 text-sm text-ink-500">{current?.vi}</p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => void speakAsync(current?.zh ?? "", { rate: 1 })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-ink-800"
            >
              <Volume2 className="h-4 w-4" /> Nghe tốc độ bình thường
            </button>
            <button
              onClick={() => void speakAsync(current?.zh ?? "", { rate: 0.5 })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-sm font-medium text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-600"
            >
              <Gauge className="h-4 w-4" /> Nghe chậm
            </button>
            <button
              onClick={shuffleSentence}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-sm font-medium text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-600"
            >
              <Shuffle className="h-4 w-4" /> Câu khác
            </button>
          </div>

          <p className="mt-2 text-xs text-ink-400">
            Câu {Math.min(index + 1, sentences.length)}/{sentences.length} · HSK {level}
          </p>
        </div>
      </Surface>

      {/* Ghi am */}
      <RecordingPanel
        status={hook.status}
        level={hook.level}
        elapsed={hook.elapsed}
        liveTranscript={hook.liveTranscript}
        onStart={() => void hook.start()}
        onStop={() => void hook.stop()}
        onCancel={hook.cancel}
      />

      {hook.error ? (
        <p className="rounded-xl border border-score-poor/30 bg-red-50 px-4 py-3 text-sm text-score-poor">
          {hook.error}
        </p>
      ) : null}

      {/* Ket qua */}
      {result ? (
        <div className="space-y-4">
          <Surface>
            <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
              <ScoreRing score={result.overallScore} />
              <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
                <StatTile label="Độ chính xác" value={result.accuracyScore} unit="%" tone="brand" />
                <StatTile label="Thanh điệu" value={result.toneScore} unit="%" tone="warn" />
                <StatTile label="Độ trôi chảy" value={result.fluencyScore} unit="%" />
                <StatTile
                  label="Engine"
                  value={result.engine === "whisper" ? "Whisper" : "Web Speech"}
                />
              </div>
            </div>

            <div className="mt-4 rounded-lg bg-ink-50 px-3 py-2 text-sm">
              <span className="text-ink-400">Nghe được: </span>
              <span className="text-ink-700">
                {result.transcript || "（không nhận dạng được văn bản — vẫn chấm được thanh điệu）"}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => void hook.start()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600"
              >
                <RotateCcw className="h-4 w-4" /> Đọc lại
              </button>
              <button
                onClick={nextSentence}
                className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-sm font-medium text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-600"
              >
                <Sparkles className="h-4 w-4" /> Câu tiếp theo
              </button>
            </div>
          </Surface>

          <section>
            <SectionTitle
              title="Chi tiết từng âm tiết"
              subtitle="Chạm vào một chữ để xem chi tiết lỗi."
            />
            <SyllableScoreGrid syllables={result.syllables} />
          </section>

          <section>
            <SectionTitle
              title="Đường cong cao độ"
              subtitle="Vùng màu cho biết kết quả của từng âm tiết theo trục thời gian."
            />
            <ToneContourChart points={result.pitchContour} syllables={result.syllables} />
          </section>

          <section>
            <SectionTitle title="Phản hồi & gợi ý sửa" />
            <FeedbackPanel issues={result.issues} tips={result.tips} notes={result.notes} />
          </section>
        </div>
      ) : null}
    </div>
  );
}

/** Vong tron hien thi diem tong the. */
function ScoreRing({ score }: { score: number }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  const color = score >= 80 ? "#1bb695" : score >= 60 ? "#f0a915" : "#e0474f";

  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
        <circle
          cx="55"
          cy="55"
          r={radius}
          fill="none"
          stroke="#eceff3"
          strokeWidth="10"
        />
        <circle
          cx="55"
          cy="55"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tabular-nums" style={{ color }}>
          {score}
        </span>
        <span className="text-[11px] font-medium text-ink-400">điểm</span>
      </div>
    </div>
  );
}
