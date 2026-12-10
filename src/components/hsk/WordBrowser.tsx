"use client";

import { useMemo, useState } from "react";
import { Eye, EyeOff, Search, Check, Star, Volume2 } from "lucide-react";

import { HanziText } from "@/components/hanzi/HanziText";
import { cn } from "@/lib/utils";
import { searchWords } from "@/core/data";
import { speakAsync } from "@/core/speech/tts";
import { useProgressStore } from "@/core/store/progress";
import type { HSKWord } from "@/core/types";

/**
 * Trinh duyet tu vung cua mot cap HSK.
 * Co the tat pinyin / nghia de luyen phan xa "nghe - doc - hieu".
 */
export function WordBrowser({ words }: { words: HSKWord[] }) {
  const [showPinyin, setShowPinyin] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "new" | "learned">("all");
  /** Khoa dang danh dau "dang doc": "w:<id tu>" hoac "x:<id cau vi du>". */
  const [speaking, setSpeaking] = useState<string | null>(null);

  const learned = useProgressStore((s) => s.learnedWordIds);
  const savedWordIds = useProgressStore((s) => s.savedWordIds);
  const learnWord = useProgressStore((s) => s.learnWord);
  const toggleSavedWord = useProgressStore((s) => s.toggleSavedWord);
  const addXp = useProgressStore((s) => s.addXp);

  const visible = useMemo(() => {
    // Dung chung ham searchWords nen tim kiem pinyin khong dau ("ni hao") van chay dung
    const pool = searchWords(query, words);
    return pool.filter((w) => {
      if (filter === "new" && learned.includes(w.id)) return false;
      if (filter === "learned" && !learned.includes(w.id)) return false;
      return true;
    });
  }, [words, query, filter, learned]);

  /** Doc mot doan tieng Trung va danh dau nut loa trong luc phat. */
  function speak(key: string, text: string, rate = 1) {
    setSpeaking(key);
    void speakAsync(text, {
      rate,
      onStart: () => setSpeaking(key),
      onEnd: () => setSpeaking((cur) => (cur === key ? null : cur)),
    }).then((ok) => {
      // Khong phat duoc (khong co giong, khong co quyen) -> bo danh dau ngay.
      if (!ok) setSpeaking((cur) => (cur === key ? null : cur));
    });
  }

  return (
    <div>
      {/* Thanh dieu khien */}
      <div className="sticky top-14 z-20 -mx-4 mb-4 border-b border-ink-100 bg-white/85 px-4 py-3 backdrop-blur lg:top-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm chữ Hán, pinyin hoặc nghĩa…"
              className="w-full rounded-xl border border-ink-100 bg-white py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-ink-100 bg-white p-1">
            {(
              [
                ["all", "Tất cả"],
                ["new", "Chưa học"],
                ["learned", "Đã học"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                  filter === key ? "bg-brand-500 text-white" : "text-ink-500 hover:bg-ink-50",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowPinyin((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
              showPinyin
                ? "border-brand-200 bg-brand-50 text-brand-700"
                : "border-ink-100 bg-white text-ink-500",
            )}
          >
            {showPinyin ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            Pinyin
          </button>
          <button
            onClick={() => setShowMeaning((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
              showMeaning
                ? "border-brand-200 bg-brand-50 text-brand-700"
                : "border-ink-100 bg-white text-ink-500",
            )}
          >
            {showMeaning ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            Nghĩa
          </button>
        </div>
      </div>

      <p className="mb-3 text-xs text-ink-400" data-testid="word-filter-count">
        {visible.length}/{words.length} từ · đã học {learned.filter((id) => words.some((w) => w.id === id)).length}
      </p>

      <ul className="grid gap-3 sm:grid-cols-2">
        {visible.map((w) => {
          const isLearned = learned.includes(w.id);
          const isSaved = savedWordIds.includes(w.id);
          return (
            <li
              key={w.id}
              className="group flex items-start justify-between gap-3 rounded-xl border border-ink-100 bg-white/80 p-4 transition-colors hover:border-brand-200"
            >
              <div className="min-w-0">
                <HanziText
                  zh={w.zh}
                  py={w.py}
                  vi={w.vi}
                  showPinyin={showPinyin}
                  showMeaning={showMeaning}
                />
                {w.example && (showPinyin || showMeaning) ? (
                  <p className="mt-2 border-t border-dashed border-ink-100 pt-2 text-xs leading-relaxed text-ink-400">
                    {showPinyin ? (
                      <span className="hanzi text-ink-600">{w.example.zh}</span>
                    ) : null}
                    {showPinyin && showMeaning ? " · " : ""}
                    {showMeaning ? w.example.vi : ""}
                    {showPinyin ? (
                      <button
                        onClick={() => speak(`x:${w.id}`, w.example?.zh ?? "")}
                        aria-label="Nghe câu ví dụ"
                        title="Nghe câu ví dụ"
                        className={cn(
                          "ml-1 inline-flex h-4 w-4 translate-y-0.5 items-center justify-center rounded transition-colors",
                          speaking === `x:${w.id}`
                            ? "text-brand-600"
                            : "text-ink-300 hover:text-brand-500",
                        )}
                      >
                        <Volume2 className="h-3 w-3" />
                      </button>
                    ) : null}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 flex-col items-center gap-1.5">
                <button
                  onClick={() => speak(`w:${w.id}`, w.zh)}
                  aria-label={"Nghe đọc từ " + w.zh}
                  title={"Nghe đọc " + w.zh}
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full border transition-colors",
                    speaking === `w:${w.id}`
                      ? "border-brand-400 bg-brand-50 text-brand-600"
                      : "border-ink-200 text-ink-300 hover:border-brand-400 hover:text-brand-500",
                  )}
                >
                  <Volume2
                    className={cn("h-4 w-4", speaking === `w:${w.id}` && "animate-pulse")}
                  />
                </button>
                <button
                  onClick={() => toggleSavedWord(w.id)}
                  aria-label="Lưu vào sổ từ"
                  title="Lưu vào sổ từ"
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full border transition-colors",
                    isSaved
                      ? "border-amber-300 bg-amber-50 text-amber-500"
                      : "border-ink-200 text-ink-200 hover:border-amber-300 hover:text-amber-400",
                  )}
                >
                  <Star className={cn("h-4 w-4", isSaved && "fill-current")} />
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
                    "flex h-7 w-7 items-center justify-center rounded-full border transition-colors",
                    isLearned
                      ? "border-brand-500 bg-brand-500 text-white"
                      : "border-ink-200 text-transparent hover:border-brand-400 hover:text-brand-400",
                  )}
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-200 py-10 text-center text-sm text-ink-400">
          Không tìm thấy từ nào phù hợp.
        </p>
      ) : null}
    </div>
  );
}
