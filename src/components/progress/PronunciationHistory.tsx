"use client";

import { useProgressStore } from "@/core/store/progress";

/**
 * Duong diem phat am gan nhat (sparkline).
 */
export function PronunciationHistory({ className }: { className?: string }) {
  const scores = useProgressStore((s) => s.pronunciationScores);

  if (scores.length < 2) {
    return (
      <p className={className}>
        Chưa đủ dữ liệu. Hãy luyện phát âm ít nhất 2 lần để xem biểu đồ tiến bộ.
      </p>
    );
  }

  const width = 320;
  const height = 64;
  const pad = 6;
  const x = (i: number) => pad + (i / (scores.length - 1)) * (width - pad * 2);
  const y = (v: number) =>
    height - pad - (Math.max(0, Math.min(100, v)) / 100) * (height - pad * 2);
  const points = scores.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full">
        <polyline
          points={points}
          fill="none"
          stroke="#1bb695"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {scores.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={i === scores.length - 1 ? 3.5 : 2} fill="#0d9279" />
        ))}
      </svg>
      <p className="mt-1 text-xs text-ink-400">
        {scores.length} lần luyện · điểm trung bình {avg}/100
      </p>
    </div>
  );
}
