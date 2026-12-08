"use client";

import { useMemo } from "react";

import type { PitchPoint, SyllableScore } from "@/core/types";
import { cn } from "@/lib/utils";

/**
 * Bieu do duong cong cao do (F0) cua ban ghi.
 *
 * - Truc X: thoi gian (giay)
 * - Truc Y: cao do doi chieu voi trung vi cua ca cau (nua pham)
 * - Vung am tiet duoc to mau theo ket qua cham
 *
 * @param points Duong cong F0 thoi gian thuc
 * @param syllables Ket qua cham tung am tiet
 */
export function ToneContourChart({
  points,
  syllables,
  className,
}: {
  points: PitchPoint[];
  syllables: SyllableScore[];
  className?: string;
}) {
  const width = 640;
  const height = 190;
  const padLeft = 34;
  const padRight = 12;
  const padTop = 14;
  const padBottom = 26;

  const model = useMemo(() => {
    const voiced = points.filter((p) => p.f0 !== null && p.f0 > 0);
    if (!voiced.length) return null;

    const sorted = voiced.map((p) => p.f0 as number).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const maxTime = points.length ? points[points.length - 1].t : 1;
    const semitones = points.map((p) => ({
      t: p.t,
      st: p.f0 ? 12 * Math.log2(p.f0 / median) : null,
    }));
    const stValues = semitones.map((s) => s.st).filter((v): v is number => v !== null);
    const minSt = stValues.length ? Math.min(...stValues) : -6;
    const maxSt = stValues.length ? Math.max(...stValues) : 6;
    const pad = 2;

    const x = (t: number) => padLeft + (t / Math.max(maxTime, 0.001)) * (width - padLeft - padRight);
    const y = (st: number) =>
      padTop +
      (1 - (st - (minSt - pad)) / Math.max(1e-6, maxSt - minSt + pad * 2)) *
        (height - padTop - padBottom);

    // Tach thanh cac doan lieng tuc (F0 = null)
    const segments: string[] = [];
    let current: string[] = [];
    for (const s of semitones) {
      if (s.st === null) {
        if (current.length > 1) segments.push(current.join(" "));
        current = [];
        continue;
      }
      current.push(`${x(s.t).toFixed(1)},${y(s.st).toFixed(1)}`);
    }
    if (current.length > 1) segments.push(current.join(" "));

    return { median, x, y, segments, maxTime, minSt, maxSt };
  }, [points]);

  if (!model) {
    return (
      <div
        className={cn(
          "flex h-40 items-center justify-center rounded-xl border border-dashed border-ink-200 text-sm text-ink-400",
          className,
        )}
      >
        Chưa đủ dữ liệu cao độ để vẽ biểu đồ — hãy thu âm gần micro hơn.
      </div>
    );
  }

  return (
    <div className={cn("rounded-xl border border-ink-100 bg-white/80 p-3", className)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        role="img"
        aria-label="Đường cong cao độ của bản ghi"
      >
        {/* Luoi ngang */}
        {[-4, -2, 0, 2, 4].map((v) => (
          <g key={v}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={model.y(v)}
              y2={model.y(v)}
              stroke={v === 0 ? "#aab6c6" : "#e4e9f0"}
              strokeDasharray={v === 0 ? "4 3" : undefined}
              strokeWidth={1}
            />
            <text
              x={6}
              y={model.y(v) + 3}
              fontSize={9}
              fill="#aab6c6"
            >
              {v > 0 ? `+${v}` : v}
            </text>
          </g>
        ))}

        {/* Vung am tiet theo ket qua cham */}
        {syllables.map((s, i) => {
          const x0 = model.x(i / Math.max(1, syllables.length));
          const x1 = model.x((i + 1) / Math.max(1, syllables.length));
          return (
            <rect
              key={s.index}
              x={x0}
              y={padTop}
              width={Math.max(0, x1 - x0)}
              height={height - padTop - padBottom}
              fill={VERDICT_FILL[s.verdict]}
              opacity={0.16}
            />
          );
        })}

        {/* Duong cong cao do */}
        {model.segments.map((seg, i) => (
          <polyline
            key={i}
            points={seg}
            fill="none"
            stroke="#0d9279"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {/* Truc thoi gian */}
        <line
          x1={padLeft}
          x2={width - padRight}
          y1={height - padBottom}
          y2={height - padBottom}
          stroke="#d4dae3"
        />
        {[0, 0.5, 1, 1.5, 2].map((t) => (
          <text
            key={t}
            x={model.x(t * model.maxTime)}
            y={height - padBottom + 13}
            fontSize={9}
            fill="#aab6c6"
            textAnchor="middle"
          >
            {(t * model.maxTime).toFixed(1)}s
          </text>
        ))}
      </svg>

      <p className="mt-1 text-center text-[11px] text-ink-400">
        Đường cong cao độ theo thời gian (nửa pham so với cao độ trung vị của câu)
      </p>
    </div>
  );
}

/** Mau nen cho tung loai ket qua cham. */
export const VERDICT_FILL: Record<SyllableScore["verdict"], string> = {
  correct: "#1bb695",
  close: "#f0a915",
  wrong: "#e0474f",
  missed: "#9aa5b1",
  extra: "#c3cbd6",
};
