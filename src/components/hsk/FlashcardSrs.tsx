"use client";

import { useMemo, useState } from "react";
import { Eye, RotateCcw, ChevronRight, CheckCircle2, Volume2 } from "lucide-react";

import { ProgressBar, Surface } from "@/components/ui/Surface";
import { useProgressStore } from "@/core/store/progress";
import { speakAsync } from "@/core/speech/tts";
import { getDueCards } from "@/core/srs/spaced-repetition";
import type { HSKWord, ReviewGrade } from "@/core/types";
import { cn } from "@/lib/utils";

const GRADES: Array<{ grade: ReviewGrade; label: string; hint: string; tone: string }> = [
  { grade: 0, label: "Quên", hint: "Xem lại sau 10 phút", tone: "bg-score-poor text-white" },
  { grade: 1, label: "Khó", hint: "Ngắn hơn một chút", tone: "bg-score-fair text-white" },
  { grade: 2, label: "Đúng", hint: "Tăng khoảng cách chuẩn", tone: "bg-brand-500 text-white" },
  { grade: 3, label: "Dễ", hint: "Tăng khoảng cách nhanh", tone: "bg-ink-900 text-white" },
];

/**
 * Phien on flashcard dung chu ky lap lai ngan quang (SRS).
 * Thu tu: cac the den lich truoc, neu het se lay tu vung moi.
 */
export function FlashcardSrs({ words }: { words: HSKWord[] }) {
  const srsCards = useProgressStore((s) => s.srsCards);
  const learnedWordIds = useProgressStore((s) => s.learnedWordIds);
  const reviewCard = useProgressStore((s) => s.reviewCard);
  const learnWord = useProgressStore((s) => s.learnWord);
  const addXp = useProgressStore((s) => s.addXp);
  const markStudiedToday = useProgressStore((s) => s.markStudiedToday);

  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  /** true khi dang phat am tu hien tai. */
  const [speaking, setSpeaking] = useState(false);

  const deck = useMemo(() => {
    const byId = new Map(words.map((w) => [w.id, w]));
    const due = getDueCards(Object.values(srsCards))
      .map((card) => byId.get(card.wordId))
      .filter((w): w is HSKWord => Boolean(w));
    const fresh = words.filter((w) => !learnedWordIds.includes(w.id));
    return [...due, ...fresh];
  }, [words, srsCards, learnedWordIds]);

  const current = deck[0];

  /** Doc tu hien tai, danh dau nut loa trong luc phat. */
  function speak(text: string, rate_ = 1) {
    setSpeaking(true);
    void speakAsync(text, {
      rate: rate_,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    }).then((ok) => {
      if (!ok) setSpeaking(false);
    });
  }

  function rate(grade: ReviewGrade) {
    if (!current) return;
    // Chi danh dau "da hoc" khi nguoi hoc tra loi dung (grade >= 2).
    // Diem 0-1 la "quen" -> the bai lai trong 10 phut, khong tinh la da hoc.
    if (grade >= 2) {
      learnWord(current.id, current.level);
    }
    reviewCard(current.id, current.level, grade);
    addXp(grade >= 2 ? 5 : 2);
    markStudiedToday();
    if (grade >= 2) setCorrectCount((c) => c + 1);
    setReviewedCount((c) => c + 1);
    setRevealed(false);
  }

  if (!current) {
    return (
      <Surface className="text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-brand-500" />
        <p className="mt-2 font-medium text-ink-800">Bạn đã ôn hết bộ từ của cấp này!</p>
        <p className="mt-1 text-sm text-ink-500">
          Quay lại sau để các thẻ đến hạn được lặp lại theo chu kỳ lặp lại ngắt quãng.
        </p>
      </Surface>
    );
  }

  const progress = deck.length ? reviewedCount / (reviewedCount + deck.length) : 0;

  return (
    <div className="space-y-4">
      <Surface className="!p-4">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium text-ink-700">
            Thẻ đến hạn: {deck.length} · Đã ôn: {reviewedCount}
          </span>
          <span className="text-ink-400">
            Đúng {correctCount}/{reviewedCount || 0}
          </span>
        </div>
        <ProgressBar value={progress * 100} tone="auto" />
      </Surface>

      <Surface>
        <div className="text-center">
          <span className="inline-block rounded-md bg-ink-50 px-2 py-0.5 text-[11px] font-medium text-ink-500">
            HSK {current.level}
          </span>
          <p className="hanzi mt-4 text-5xl font-medium text-ink-900">{current.zh}</p>

          <div className="mt-3 flex justify-center gap-2">
            <button
              onClick={() => speak(current.zh)}
              aria-label={"Nghe đọc từ " + current.zh}
              title={"Nghe đọc " + current.zh}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                speaking
                  ? "border-brand-400 bg-brand-50 text-brand-600"
                  : "border-ink-200 text-ink-500 hover:border-brand-300 hover:text-brand-600",
              )}
            >
              <Volume2 className={cn("h-3.5 w-3.5", speaking && "animate-pulse")} />
              {speaking ? "Đang đọc…" : "Nghe"}
            </button>
            <button
              onClick={() => speak(current.zh, 0.5)}
              aria-label="Nghe chậm"
              title="Nghe chậm"
              className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 px-3 py-1.5 text-xs font-medium text-ink-500 transition-colors hover:border-brand-300 hover:text-brand-600"
            >
              Chậm
            </button>
          </div>

          {revealed ? (
            <div className="mt-3 space-y-1">
              <p className="pinyin text-lg font-medium text-brand-600">{current.py}</p>
              <p className="text-ink-600">{current.vi}</p>
              {current.example ? (
                <p className="mt-3 border-t border-dashed border-ink-100 pt-3 text-sm text-ink-500">
                  <span className="hanzi text-ink-700">{current.example.zh}</span>
                  <br />
                  <span className="pinyin text-xs text-brand-600">{current.example.py}</span>
                  <br />
                  {current.example.vi}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-3 text-sm text-ink-400">
              Nhớ nghĩa và cách đọc, rồi bấm “Xem đáp án”.
            </p>
          )}

          <div className="mt-6">
            {revealed ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {GRADES.map((g) => (
                  <button
                    key={g.grade}
                    onClick={() => rate(g.grade)}
                    className={cn(
                      "rounded-xl px-3 py-2.5 text-sm font-semibold transition-transform hover:-translate-y-0.5",
                      g.tone,
                    )}
                  >
                    {g.label}
                    <span className="mt-0.5 block text-[10px] font-normal opacity-80">{g.hint}</span>
                  </button>
                ))}
              </div>
            ) : (
              <button
                onClick={() => setRevealed(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
              >
                <Eye className="h-4 w-4" /> Xem đáp án
              </button>
            )}
          </div>
        </div>
      </Surface>

      <p className="flex items-center justify-center gap-1.5 text-xs text-ink-400">
        <RotateCcw className="h-3.5 w-3.5" />
        Thẻ quên sẽ quay lại sau 10 phút · Thẻ đúng sẽ giãn dần khoảng cách.
        <ChevronRight className="h-3.5 w-3.5" />
      </p>
    </div>
  );
}
