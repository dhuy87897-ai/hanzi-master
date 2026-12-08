"use client";

import { useMemo, useState } from "react";
import { Check, Search, Trash2, Volume2, Turtle, X } from "lucide-react";

import { HanziText } from "@/components/hanzi/HanziText";
import { cn } from "@/lib/utils";
import { allWords, searchWords } from "@/core/data";
import { useProgressStore } from "@/core/store/progress";
import { speakAsync } from "@/core/speech/tts";
import type { HSKLevel, HSKWord } from "@/core/types";

/** Che do cua so tu vung. */
type Mode = "list" | "review";

/**
 * So tu vung: noi luu nhung tu muon on lai.
 *
 * - Che do "Danh sach": xem, nghe, xoa tu da luu.
 * - Che do "On tap": the flashcard, danh gia "Da biet / Chua biet" —
 *   ket qua duoc day vao lich SRS nhu mot phien flashcard binh thuong.
 */
export function Notebook() {
  const [mode, setMode] = useState<Mode>("list");
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<HSKLevel | 0>(0);
  const [revealed, setRevealed] = useState(false);
  const [index, setIndex] = useState(0);

  const savedWordIds = useProgressStore((s) => s.savedWordIds);
  const learnedWordIds = useProgressStore((s) => s.learnedWordIds);
  const toggleSavedWord = useProgressStore((s) => s.toggleSavedWord);
  const learnWord = useProgressStore((s) => s.learnWord);
  const reviewCard = useProgressStore((s) => s.reviewCard);
  const addXp = useProgressStore((s) => s.addXp);

  // Dung chung ham searchWords() cua lop du lieu: ho tro pinyin khong dau
  // ("ni hao") va nghia tieng Viet khong dau ("hoc" -> "hoc").
  const saved = useMemo(() => {
    const pool = allWords.filter(
      (w) => savedWordIds.includes(w.id) && (!levelFilter || w.level === levelFilter),
    );
    return searchWords(query, pool);
  }, [savedWordIds, query, levelFilter]);

  const deck = useMemo(
    () => allWords.filter((w) => savedWordIds.includes(w.id)),
    [savedWordIds],
  );
  const current: HSKWord | undefined = deck[index % Math.max(deck.length, 1)];

  const answer = (known: boolean) => {
    if (!current) return;
    reviewCard(current.id, current.level, known ? 3 : 0);
    if (known) {
      if (!learnedWordIds.includes(current.id)) {
        learnWord(current.id, current.level);
        addXp(5);
      }
    }
    setRevealed(false);
    setIndex((i) => (i + 1) % Math.max(deck.length, 1));
  };
  return (
    <div className="space-y-4">
      {/* Chuyen che do */}
      <div className="flex items-center gap-1 rounded-xl border border-ink-100 bg-white p-1">
        {(
          [
            ["list", `Danh sách (${deck.length})`],
            ["review", "Ôn tập nhanh"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => {
              setMode(key);
              setRevealed(false);
              setIndex(0);
            }}
            className={cn(
              "flex-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
              mode === key ? "bg-brand-500 text-white" : "text-ink-500 hover:bg-ink-50",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "list" ? (
        <div>
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm trong sổ từ…"
              className="w-full rounded-xl border border-ink-100 bg-white py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {[0, 1, 2, 3, 4].map((lv) => (
              <button
                key={lv}
                onClick={() => setLevelFilter(lv as HSKLevel | 0)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                  levelFilter === lv
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-ink-100 bg-white text-ink-500 hover:border-brand-300",
                )}
              >
                {lv === 0 ? "Tất cả" : `HSK ${lv}`}
              </button>
            ))}
          </div>

          {saved.length === 0 ? (
            <p className="rounded-xl border border-dashed border-ink-200 py-10 text-center text-sm text-ink-400">
              Chưa lưu từ nào. Bấm biểu tượng ngôi sao trong danh sách từ HSK để thêm vào sổ.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {saved.map((w) => {
                const isLearned = learnedWordIds.includes(w.id);
                return (
                  <li
                    key={w.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-ink-100 bg-white/80 p-4"
                  >
                    <div className="min-w-0">
                      <HanziText zh={w.zh} py={w.py} vi={w.vi} />
                      {w.example ? (
                        <p className="mt-2 border-t border-dashed border-ink-100 pt-2 text-xs text-ink-400">
                          <span className="hanzi text-ink-600">{w.example.zh}</span> · {w.example.vi}
                        </p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-ink-50 px-1.5 py-0.5 text-[11px] text-ink-400">
                          HSK {w.level}
                        </span>
                        <button
                          onClick={() => void speakAsync(w.zh)}
                          aria-label="Nghe từ"
                          className="inline-flex items-center gap-1 rounded-md border border-ink-100 px-1.5 py-0.5 text-[11px] text-ink-500 transition-colors hover:border-brand-300 hover:text-brand-600"
                        >
                          <Volume2 className="h-3 w-3" /> Nghe
                        </button>
                        <button
                          onClick={() => void speakAsync(w.zh, { rate: 0.5 })}
                          aria-label="Nghe chậm"
                          className="inline-flex items-center gap-1 rounded-md border border-ink-100 px-1.5 py-0.5 text-[11px] text-ink-500 transition-colors hover:border-brand-300 hover:text-brand-600"
                        >
                          <Turtle className="h-3 w-3" /> Chậm
                        </button>
                        <button
                          onClick={() => {
                            if (!isLearned) {
                              learnWord(w.id, w.level);
                              addXp(5);
                            }
                          }}
                          aria-label="Đánh dấu đã học"
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] transition-colors",
                            isLearned
                              ? "border-brand-500 bg-brand-500 text-white"
                              : "border-ink-100 text-ink-400 hover:border-brand-300",
                          )}
                        >
                          <Check className="h-3 w-3" /> Đã học
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleSavedWord(w.id)}
                      aria-label="Xoá khỏi sổ từ"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-ink-100 text-ink-300 transition-colors hover:border-red-200 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        <ReviewDeck deck={deck} current={current} revealed={revealed} onReveal={() => setRevealed(true)} onAnswer={answer} />
      )}
    </div>
  );
}
/**
 * Bo the on nhanh trong so tu vung.
 */
function ReviewDeck({
  deck,
  current,
  revealed,
  onReveal,
  onAnswer,
}: {
  deck: HSKWord[];
  current?: HSKWord;
  revealed: boolean;
  onReveal: () => void;
  onAnswer: (known: boolean) => void;
}) {
  if (!current) {
    return (
      <p className="rounded-xl border border-dashed border-ink-200 py-10 text-center text-sm text-ink-400">
        Sổ từ đang trống. Hãy lưu vài từ trước khi ôn tập.
      </p>
    );
  }

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-6 text-center">
      <p className="hanzi text-5xl font-medium text-ink-900">{current.zh}</p>

      {revealed ? (
        <div className="mt-4 space-y-1.5">
          <p className="pinyin text-lg font-medium text-brand-600">{current.py}</p>
          <p className="text-sm text-ink-500">{current.vi}</p>
          {current.example ? (
            <p className="mt-3 border-t border-dashed border-ink-100 pt-3 text-xs text-ink-400">
              <span className="hanzi text-ink-600">{current.example.zh}</span> · {current.example.vi}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-400">Nhìn chữ Hán, nhớ lại pinyin và nghĩa.</p>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          onClick={() => void speakAsync(current.zh)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-ink-100 px-3 py-1.5 text-xs font-medium text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-600"
        >
          <Volume2 className="h-3.5 w-3.5" /> Nghe
        </button>
        <button
          onClick={() => void speakAsync(current.zh, { rate: 0.5 })}
          className="inline-flex items-center gap-1.5 rounded-xl border border-ink-100 px-3 py-1.5 text-xs font-medium text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-600"
        >
          <Turtle className="h-3.5 w-3.5" /> Nghe chậm
        </button>
      </div>

      <div className="mt-6">
        {!revealed ? (
          <button
            onClick={onReveal}
            className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
          >
            Xem đáp án
          </button>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => onAnswer(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-4 py-2.5 text-sm font-medium text-ink-600 transition-colors hover:border-red-300 hover:text-red-500"
            >
              <X className="h-4 w-4" /> Chưa biết
            </button>
            <button
              onClick={() => onAnswer(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
            >
              <Check className="h-4 w-4" /> Đã biết
            </button>
          </div>
        )}
      </div>

      <p className="mt-5 text-xs text-ink-400">Còn {deck.length} từ trong sổ</p>
    </div>
  );
}
