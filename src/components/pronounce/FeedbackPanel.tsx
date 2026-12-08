"use client";

import { AlertTriangle, Lightbulb } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Hien thi cac loi sai va goi y sua (tieng Viet).
 */
export function FeedbackPanel({
  issues,
  tips,
  notes,
  className,
}: {
  issues: string[];
  tips: string[];
  notes?: string[];
  className?: string;
}) {
  return (
    <div className={cn("grid gap-3 sm:grid-cols-2", className)}>
      {notes?.length ? (
        <div className="sm:col-span-2 rounded-xl border border-ink-100 bg-ink-50/70 px-4 py-3 text-sm text-ink-600">
          {notes.map((note, i) => (
            <p key={i}>{note}</p>
          ))}
        </div>
      ) : null}
      <div className="rounded-xl border border-ink-100 bg-white/80 p-4">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink-800">
          <AlertTriangle className="h-4 w-4 text-score-poor" /> Lỗi phát hiện
        </p>
        {issues.length ? (
          <ul className="space-y-1.5">
            {issues.map((issue, i) => (
              <li key={i} className="flex gap-2 text-sm text-ink-600">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-score-poor" />
                <span>{issue}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-brand-600">Không phát hiện lỗi đáng kể.</p>
        )}
      </div>

      <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-4">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink-800">
          <Lightbulb className="h-4 w-4 text-score-fair" /> Gợi ý sửa
        </p>
        <ul className="space-y-1.5">
          {tips.map((tip, i) => (
            <li key={i} className="flex gap-2 text-sm text-ink-700">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
