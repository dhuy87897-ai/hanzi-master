"use client";

import { useState } from "react";
import { Check, X, Volume2, Trophy, RefreshCw } from "lucide-react";

import { Surface, ProgressBar } from "@/components/ui/Surface";
import { speakAsync } from "@/core/speech/tts";
import { useProgressStore } from "@/core/store/progress";
import type { HSKWord, HSKSentence } from "@/core/types";
import { cn } from "@/lib/utils";

/** Mot cau hoi luyen tap. */
interface Question {
  id: string;
  kind: "meaning" | "listen" | "fill" | "order" | "translate";
  prompt: string;
  py?: string;
  options?: string[];
  answer: string;
  explanation?: string;
  tokens?: string[];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

function pickOne<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Tao bo cau hoi ngau nhien tu tu vung va cau mau cua cap. */
function buildQuestions(words: HSKWord[], sentences: HSKSentence[], count: number): Question[] {
  const pool = [...words];
  const questions: Question[] = [];
  const kinds: Question["kind"][] = ["meaning", "listen", "fill", "order", "translate"];

  for (let i = 0; i < count && pool.length; i++) {
    const kind = kinds[i % kinds.length];
    const word = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const distractors = shuffle(pool.filter((w) => w.id !== word.id)).slice(0, 3);
    const id = "q" + i + "-" + word.id;

    if (kind === "listen") {
      questions.push({
        id,
        kind,
        prompt: "Nghe và chọn đáp án đúng",
        options: shuffle([word.zh].concat(distractors.map((d) => d.zh))),
        answer: word.zh,
        explanation: word.zh + " (" + word.py + ") = " + word.vi,
      });
      continue;
    }

    if (kind === "translate") {
      questions.push({
        id,
        kind,
        prompt: "Dịch sang tiếng Trung: “" + word.vi + "”",
        options: shuffle([word.zh].concat(distractors.map((d) => d.zh))),
        answer: word.zh,
        explanation: word.vi + " = " + word.zh + " (" + word.py + ")",
      });
      continue;
    }

    if (kind === "fill") {
      const candidates = sentences.filter((s) => s.zh.includes(word.zh));
      if (candidates.length) {
        const sentence = pickOne(candidates);
        questions.push({
          id,
          kind,
          prompt: "Điền từ còn thiếu: " + sentence.zh.replace(word.zh, "＿＿"),
          py: sentence.py,
          options: shuffle([word.zh].concat(distractors.map((d) => d.zh))),
          answer: word.zh,
          explanation: sentence.vi,
        });
        continue;
      }
    }

    if (kind === "order") {
      const sentence = pickOne(sentences);
      const tokens = sentence.zh.split(/(?=[\u4e00-\u9fa5])/).filter(Boolean);
      if (tokens.length >= 3) {
        questions.push({
          id,
          kind,
          prompt: "Sắp xếp các từ cho đúng thứ tự",
          tokens: shuffle(tokens),
          answer: sentence.zh,
          explanation: sentence.zh + " (" + sentence.py + ") — " + sentence.vi,
        });
        continue;
      }
    }

    // Mac dinh: nghia cua tu
    questions.push({
      id,
      kind: "meaning",
      prompt: word.zh,
      py: word.py,
      options: shuffle([word.vi].concat(distractors.map((d) => d.vi))),
      answer: word.vi,
      explanation: word.zh + " (" + word.py + ") = " + word.vi,
    });
  }

  return questions;
}

/** Dong co luyen tap trong nghe, nghia, dieu tu va xep cau. */
export function QuizEngine({
  words,
  sentences,
  questionCount = 10,
}: {
  words: HSKWord[];
  sentences: HSKSentence[];
  questionCount?: number;
}) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);
  const [pickedTokens, setPickedTokens] = useState<string[]>([]);

  const addXp = useProgressStore((s) => s.addXp);
  const markStudiedToday = useProgressStore((s) => s.markStudiedToday);

  function start() {
    setQuestions(buildQuestions(words, sentences, questionCount));
    setIndex(0);
    setSelected(null);
    setCorrect(0);
    setFinished(false);
    setPickedTokens([]);
    markStudiedToday();
  }

  function answer(option: string) {
    if (selected || !questions[index]) return;
    setSelected(option);
    if (option === questions[index].answer) {
      setCorrect((c) => c + 1);
      addXp(10);
    }
  }

  function next() {
    if (index + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setPickedTokens([]);
  }

  if (!questions.length) {
    return (
      <Surface className="text-center">
        <p className="text-ink-600">Chưa có câu hỏi — bấm “Bắt đầu” để tạo bộ câu hỏi mới.</p>
        <button
          onClick={start}
          className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Bắt đầu
        </button>
      </Surface>
    );
  }

  if (finished) {
    const pct = Math.round((correct / questions.length) * 100);
    return (
      <Surface className="text-center">
        <Trophy className="mx-auto h-10 w-10 text-score-fair" />
        <p className="mt-2 text-2xl font-bold text-ink-900">
          {correct}/{questions.length}
        </p>
        <p className="text-sm text-ink-500">Bạn đúng {pct}% câu.</p>
        <button
          onClick={start}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
        >
          <RefreshCw className="h-4 w-4" /> Làm lại
        </button>
      </Surface>
    );
  }

  const q = questions[index];
  const isOrder = q.kind === "order";

  return (
    <div className="space-y-4">
      <Surface className="!p-4">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium text-ink-700">
            Câu {index + 1}/{questions.length}
          </span>
          <span className="text-ink-400">Đúng {correct}</span>
        </div>
        <ProgressBar value={((index + (selected ? 1 : 0)) / questions.length) * 100} />
      </Surface>

      <Surface>
        <div className="mb-4">
          {q.kind === "listen" ? (
            <button
              onClick={() => void speakAsync(q.answer)}
              className="inline-flex items-center gap-2 rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-ink-800"
            >
              <Volume2 className="h-4 w-4" /> Nghe từ này
            </button>
          ) : (
            <p className="text-lg font-medium text-ink-900">{q.prompt}</p>
          )}
          {q.py ? <p className="pinyin mt-1 text-sm text-brand-600">{q.py}</p> : null}
        </div>

        {isOrder ? (
          <div className="space-y-3">
            <div className="flex min-h-12 flex-wrap gap-2 rounded-xl border border-dashed border-ink-200 bg-ink-50/50 p-3">
              {pickedTokens.length ? (
                pickedTokens.map((token, i) => (
                  <button
                    key={token + "-" + i}
                    onClick={() => setPickedTokens((t) => t.filter((_, idx) => idx !== i))}
                    className="hanzi rounded-lg bg-brand-500 px-3 py-1.5 text-lg text-white"
                  >
                    {token}
                  </button>
                ))
              ) : (
                <span className="px-2 py-2 text-sm text-ink-400">
                  Chạm các từ bên dưới theo đúng thứ tự
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {(q.tokens ?? []).map((token, i) => (
                <button
                  key={token + "-" + i}
                  onClick={() => setPickedTokens((t) => t.concat(token))}
                  className="hanzi rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-lg hover:border-brand-300"
                >
                  {token}
                </button>
              ))}
            </div>

            <button
              onClick={() => answer(pickedTokens.join(""))}
              disabled={!pickedTokens.length}
              className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Kiểm tra
            </button>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {(q.options ?? []).map((option) => {
              const isRight = option === q.answer;
              const isPicked = option === selected;
              const isHan = q.kind === "listen" || q.kind === "translate";
              let tone = "border-ink-200 bg-white hover:border-brand-300";
              if (selected) {
                if (isRight) tone = "border-brand-500 bg-brand-50 text-brand-800";
                else if (isPicked) tone = "border-score-poor bg-red-50 text-score-poor";
                else tone = "border-ink-100 bg-white text-ink-400";
              }
              return (
                <button
                  key={option}
                  onClick={() => answer(option)}
                  disabled={Boolean(selected)}
                  className={cn("flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors", tone)}
                >
                  <span className={cn(isHan ? "hanzi text-base" : "")}>{option}</span>
                  {selected && isRight ? <Check className="h-4 w-4 text-brand-500" /> : null}
                  {selected && isPicked && !isRight ? <X className="h-4 w-4 text-score-poor" /> : null}
                </button>
              );
            })}
          </div>
        )}

        {selected ? (
          <div className="mt-4 rounded-lg bg-ink-50 px-3 py-2 text-sm text-ink-600">{q.explanation}</div>
        ) : null}

        <div className="mt-4 flex justify-end">
          <button
            onClick={next}
            disabled={!selected}
            className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-600 disabled:opacity-40"
          >
            {index + 1 >= questions.length ? "Xem kết quả" : "Câu tiếp"}
          </button>
        </div>
      </Surface>
    </div>
  );
}
