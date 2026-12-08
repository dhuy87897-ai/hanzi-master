"use client";

import { Flame, Star, Clock, Mic, MessageCircle, RotateCcw } from "lucide-react";

import { ProgressBar, SectionTitle, StatTile, Surface } from "@/components/ui/Surface";
import { PronunciationHistory } from "@/components/progress/PronunciationHistory";
import { useProgressStore, useAveragePronunciation } from "@/core/store/progress";
import { getLevelStats, wordsByLevel } from "@/core/data";

export default function ProgressPage() {
  const xp = useProgressStore((s) => s.xp);
  const streak = useProgressStore((s) => s.streak);
  const totalMinutes = useProgressStore((s) => s.totalMinutes);
  const learned = useProgressStore((s) => s.learnedWordIds);
  const attempts = useProgressStore((s) => s.pronunciationAttempts);
  const sessions = useProgressStore((s) => s.conversationSessions);
  const reset = useProgressStore((s) => s.reset);
  const avgPronunciation = useAveragePronunciation();

  const stats = getLevelStats();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:py-12">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Tiến độ</h1>
        <p className="mt-1 text-ink-500">Theo dõi chuỗi ngày học, XP và tỷ lệ chính xác theo từng cấp HSK.</p>
      </header>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile
          label="Chuỗi ngày"
          value={streak}
          unit="ngày"
          tone="warn"
        />
        <StatTile label="XP" value={xp} unit="điểm" tone="brand" />
        <StatTile label="Thời gian" value={totalMinutes} unit="phút" />
        <StatTile label="Từ đã học" value={learned.length} />
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <StatTile label="Luyện phát âm" value={attempts} unit="lần" />
        <StatTile label="Điểm phát âm TB" value={avgPronunciation} unit="%" tone="brand" />
        <StatTile label="Hội thoại" value={sessions} unit="phiên" />
      </div>

      <Surface className="mb-6">
        <SectionTitle
          title="Lịch sử điểm phát âm"
          subtitle="Mỗi lần luyện phát âm được ghi lại để theo dõi tiến bộ."
        />
        <PronunciationHistory className="text-sm text-ink-500" />
      </Surface>

      <Surface className="mb-6">
        <SectionTitle
          title="Tiến độ theo cấp HSK"
          subtitle="Dựa trên số từ đã đánh dấu học trong từng bộ."
        />
        <div className="space-y-4">
          {stats.map((s) => {
            const pool = wordsByLevel[s.level];
            const done = pool.filter((w) => learned.includes(w.id)).length;
            const percent = pool.length ? Math.round((done / pool.length) * 100) : 0;
            return (
              <div key={s.level}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-ink-700">HSK {s.level}</span>
                  <span className="tabular-nums text-ink-500">
                    {done}/{pool.length} · {percent}%
                  </span>
                </div>
                <ProgressBar value={percent} tone="auto" />
              </div>
            );
          })}
        </div>
      </Surface>

      <Surface>
        <SectionTitle title="Nhật ký hoạt động" subtitle="Các chỉ số được lưu cục bộ trên thiết bị của bạn." />
        <ul className="space-y-2 text-sm text-ink-600">
          <li className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-score-fair" /> Chuỗi ngày học liên tục: {streak} ngày
          </li>
          <li className="flex items-center gap-2">
            <Star className="h-4 w-4 text-brand-500" /> Tổng XP: {xp}
          </li>
          <li className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-ink-400" /> Tổng thời gian học: {totalMinutes} phút
          </li>
          <li className="flex items-center gap-2">
            <Mic className="h-4 w-4 text-score-poor" /> Số lần luyện phát âm: {attempts}
          </li>
          <li className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-brand-600" /> Số phiên hội thoại: {sessions}
          </li>
        </ul>
        <button
          onClick={() => {
            if (confirm("Xóa toàn bộ tiến độ đã lưu? Hành động này không thể hoàn tác.")) reset();
          }}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-2 text-xs font-medium text-ink-500 transition-colors hover:border-score-poor hover:text-score-poor"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Đặt lại tiến độ
        </button>
      </Surface>
    </div>
  );
}
