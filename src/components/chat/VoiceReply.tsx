"use client";

import { Mic, Square, Volume2, Sparkles } from "lucide-react";

import { usePronunciation } from "@/core/hooks/usePronunciation";
import { speakAsync } from "@/core/speech/tts";
import { cn } from "@/lib/utils";

/**
 * Trang box "tra loi bang giong noi" trong khung hoi thoai.
 *
 * Ghi am -> nhan dien -> cham diem so voi cau mau, hien thi ngan gon.
 */
export function VoiceReply({
  target,
  targetPy,
  onSpoken,
}: {
  target: string;
  targetPy: string;
  onSpoken?: (transcript: string) => void;
}) {
  const hook = usePronunciation({ zh: target, py: targetPy });
  const recording = hook.status === "recording";
  const processing = hook.status === "processing";

  const result = hook.result;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <button
          onClick={recording ? () => void hook.stop() : () => void hook.start()}
          disabled={processing}
          aria-label={recording ? "Dừng ghi" : "Ghi âm trả lời"}
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-all disabled:opacity-60",
            recording ? "recording-ring bg-score-poor" : "bg-brand-500 hover:bg-brand-600",
          )}
        >
          {recording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-4 w-4" />}
        </button>

        <div className="min-w-0 flex-1">
          {recording ? (
            <p className="text-sm text-ink-600">
              Đang ghi… hãy trả lời bằng tiếng Trung.
            </p>
          ) : processing ? (
            <p className="text-sm text-ink-500">Đang chấm điểm phát âm…</p>
          ) : result ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span
                className={cn(
                  "inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white",
                  result.overallScore >= 80
                    ? "bg-brand-500"
                    : result.overallScore >= 60
                      ? "bg-score-fair"
                      : "bg-score-poor",
                )}
              >
                {result.overallScore}
              </span>
              <span className="min-w-0 flex-1 truncate text-ink-500">
                {result.transcript || "Không nhận dạng được văn bản"}
              </span>
              {result.issues.length ? (
                <span className="text-xs text-score-poor">{result.issues[0]}</span>
              ) : (
                <span className="text-xs text-brand-600">Phát âm tốt!</span>
              )}
            </div>
          ) : (
            <p className="text-sm text-ink-400">
              Nhấn mic để trả lời bằng giọng nói (được chấm điểm phát âm).
            </p>
          )}
        </div>

        <button
          onClick={() => void speakAsync(target)}
          aria-label="Nghe câu mẫu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink-100 bg-white text-ink-400 transition-colors hover:border-brand-300 hover:text-brand-600"
        >
          <Volume2 className="h-4 w-4" />
        </button>

        {result ? (
          <button
            onClick={() => {
              onSpoken?.(result.transcript);
              hook.reset();
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-ink-900 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-ink-800"
          >
            <Sparkles className="h-3 w-3" /> Gửi
          </button>
        ) : null}
      </div>

      {hook.error ? (
        <p className="text-xs text-score-poor">{hook.error}</p>
      ) : null}
    </div>
  );
}
