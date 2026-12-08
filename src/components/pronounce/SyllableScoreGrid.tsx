"use client";

import { useState } from "react";

import type { SyllableScore } from "@/core/types";
import { cn } from "@/lib/utils";
import { VERDICT_FILL } from "./ToneContourChart";

const VERDICT_LABEL: Record<SyllableScore["verdict"], string> = {
  correct: "Đúng",
  close: "Gần đúng",
  wrong: "Sai",
  missed: "Bỏ sót",
  extra: "Thừa",
};

/**
 * Luoi diem tung am tiet: moi o la mot chu Han, to mau theo ket qua cham.
 */
export function SyllableScoreGrid({
  syllables,
  className,
}: {
  syllables: SyllableScore[];
  className?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const selected = syllables.find((s) => s.index === active) ?? null;

  if (!syllables.length) return null;

  return (
    <div className={cn("rounded-xl border border-ink-100 bg-white/80 p-4", className)}>
      <div className="flex flex-wrap gap-2">
        {syllables.map((s) => (
          <button
            key={s.index}
            onClick={() => setActive(active === s.index ? null : s.index)}
            className={cn(
              "syllable-cell group relative flex min-w-[64px] flex-col items-center gap-0.5 rounded-xl border px-3 py-2 text-center transition-all",
              active === s.index ? "ring-2 ring-ink-900/15" : "",
            )}
            style={{
              borderColor: `${VERDICT_FILL[s.verdict]}55`,
              backgroundColor: `${VERDICT_FILL[s.verdict]}14`,
            }}
          >
            <span className="hanzi text-2xl font-medium text-ink-900">{s.zh || "—"}</span>
            <span className="pinyin text-[11px] text-brand-700">{s.py}</span>
            <span className="flex items-center gap-1 text-[10px] text-ink-500">
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: VERDICT_FILL[s.verdict] }}
              />
              {VERDICT_LABEL[s.verdict]} · {s.score}
            </span>
          </button>
        ))}
      </div>

      {selected ? (
        <div className="mt-3 rounded-lg bg-ink-50/80 px-3 py-2 text-sm">
          <p className="font-medium text-ink-800">
            {selected.zh} <span className="text-brand-700">{selected.py}</span>
            <span className="ml-2 text-xs text-ink-400">
              Thanh mong doi: {selected.expectedTone} · Thanh đo được: 
              {selected.detectedTone === null ? "không rõ" : selected.detectedTone}
            </span>
          </p>
          {selected.spokenPy ? (
            <p className="mt-0.5 text-xs text-ink-500">Nghe được: {selected.spokenPy}</p>
          ) : null}
          {selected.issue ? (
            <p className="mt-1 text-xs text-score-poor">{selected.issue}</p>
          ) : (
            <p className="mt-1 text-xs text-brand-600">Âm tiết này đã đọc chính xác.</p>
          )}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-400">
        {(Object.keys(VERDICT_LABEL) as Array<SyllableScore["verdict"]>).map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: VERDICT_FILL[k] }}
            />
            {VERDICT_LABEL[k]}
          </span>
        ))}
      </div>
    </div>
  );
}
