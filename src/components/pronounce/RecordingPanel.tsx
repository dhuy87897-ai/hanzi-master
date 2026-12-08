"use client";

import { Mic, Square, Volume2, AudioLines } from "lucide-react";

import type { RecorderStatus } from "@/core/types";
import { cn } from "@/lib/utils";

/**
 * Bang dieu khien ghi am: nut mic, dong ho, muc do am va transcript truc tiep.
 */
export function RecordingPanel({
  status,
  level,
  elapsed,
  liveTranscript,
  onStart,
  onStop,
  onCancel,
}: {
  status: RecorderStatus;
  level: number;
  elapsed: number;
  liveTranscript: string;
  onStart: () => void;
  onStop: () => void;
  onCancel: () => void;
}) {
  const recording = status === "recording";
  const processing = status === "processing";

  return (
    <div className="rounded-xl border border-ink-100 bg-white/80 p-4">
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          {recording ? (
            <span className="recording-ring pointer-events-none absolute inset-0 rounded-full bg-score-poor/20" />
          ) : null}
          <button
            onClick={recording ? onStop : onStart}
            disabled={processing || status === "requesting"}
            aria-label={recording ? "Dừng ghi" : "Bắt đầu ghi"}
            className={cn(
              "flex h-20 w-20 items-center justify-center rounded-full text-white shadow-card transition-all",
              "disabled:cursor-not-allowed disabled:opacity-60",
              recording
                ? "bg-score-poor hover:bg-red-600"
                : "bg-brand-500 hover:bg-brand-600 hover:scale-105",
            )}
          >
            {recording ? (
              <Square className="h-7 w-7 fill-current" />
            ) : processing ? (
              <AudioLines className="h-7 w-7 animate-pulse" />
            ) : (
              <Mic className="h-8 w-8" />
            )}
          </button>
        </div>

        <div className="text-center">
          <p className="text-sm font-medium text-ink-700">
            {recording
              ? "Đang ghi… hãy đọc câu một lần, tự nhiên nhất có thể."
              : processing
                ? "Đang phân tích cao độ và đối chiếu…"
                : "Nhấn nút mic để bắt đầu đọc câu."}
          </p>
          {recording ? (
            <p className="mt-0.5 font-mono text-xs text-ink-400">
              {elapsed.toFixed(1)}s
            </p>
          ) : null}
        </div>

        {/* Dong ho muc do am */}
        <div className="flex h-8 w-full max-w-xs items-end gap-0.5" aria-hidden>
          {Array.from({ length: 28 }).map((_, i) => {
            const active = recording && i / 28 < level;
            return (
              <span
                key={i}
                className={cn(
                  "flex-1 rounded-sm transition-all",
                  active ? "bg-brand-500" : "bg-ink-100",
                )}
                style={{ height: `${20 + (active ? 40 * level : 12)}%` }}
              />
            );
          })}
        </div>

        {liveTranscript ? (
          <p className="w-full rounded-lg bg-ink-50 px-3 py-2 text-center text-sm text-ink-600">
            <span className="text-ink-400">Nghe được: </span>
            {liveTranscript}
          </p>
        ) : null}

        {recording ? (
          <button
            onClick={onCancel}
            className="text-xs font-medium text-ink-400 underline-offset-2 hover:text-ink-600 hover:underline"
          >
            Hủy ghi
          </button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Nut phat am tieng chuan (boc them de dung chung trong cac man hinh).
 */
export function SpeakButton({
  text,
  rate = 1,
  label,
  className,
}: {
  text: string;
  rate?: number;
  label?: string;
  className?: string;
}) {
  return (
    <button
      onClick={() => {
        // Import dong de tranh nap TTS khi nguoi dung chua mo man hinh phat am
        void import("@/core/speech/tts").then((m) => m.speakAsync(text, { rate }));
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border border-ink-100 bg-white px-3 py-1.5 text-xs font-medium text-ink-600 transition-colors",
        "hover:border-brand-300 hover:text-brand-600",
        className,
      )}
    >
      <Volume2 className="h-3.5 w-3.5" />
      {label ?? (rate < 1 ? "Nghe chậm" : "Nghe")}
    </button>
  );
}
