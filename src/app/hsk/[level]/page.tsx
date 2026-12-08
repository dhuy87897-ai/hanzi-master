import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Layers, ListChecks } from "lucide-react";

import { WordBrowser } from "@/components/hsk/WordBrowser";
import { getWords, getGrammar } from "@/core/data";
import type { HSKLevel } from "@/core/types";

/** Sinh trang tinh cho 4 cap HSK. */
export function generateStaticParams() {
  return [{ level: "1" }, { level: "2" }, { level: "3" }, { level: "4" }];
}

export default async function HskLevelPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = Number(raw) as HSKLevel;
  if (![1, 2, 3, 4].includes(level)) notFound();

  const words = getWords(level);
  const grammar = getGrammar(level);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 lg:py-10">
      <Link
        href="/hsk"
        className="mb-4 inline-flex items-center gap-1 text-sm text-ink-500 transition-colors hover:text-brand-600"
      >
        <ChevronLeft className="h-4 w-4" /> Tất cả cấp HSK
      </Link>

      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Từ vựng HSK {level}</h1>
        <p className="mt-1 text-sm text-ink-500">
          {words.length} từ · {grammar.length} điểm ngữ pháp
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/hsk/${level}/flashcards`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
          >
            <Layers className="h-4 w-4" /> Ôn flashcard (SRS)
          </Link>
          <Link
            href={`/hsk/${level}/quiz`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-600"
          >
            <ListChecks className="h-4 w-4" /> Luyện tập trắc nghiệm
          </Link>
        </div>
      </header>

      {grammar.length ? (
        <details className="mb-6 rounded-xl border border-ink-100 bg-white/70 px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium text-ink-800">
            Điểm ngữ pháp trọng tâm của HSK {level}
          </summary>
          <ul className="mt-3 space-y-3">
            {grammar.map((g) => (
              <li key={g.id} className="border-l-2 border-brand-200 pl-3">
                <p className="text-sm font-semibold text-ink-800">{g.title}</p>
                <p className="mt-0.5 text-sm text-ink-500">{g.explanation}</p>
                {g.pattern ? (
                  <p className="mt-1 font-mono text-xs text-brand-700">{g.pattern}</p>
                ) : null}
                {g.examples.map((ex) => (
                  <p key={ex.zh} className="mt-1 text-xs text-ink-500">
                    <span className="hanzi text-ink-700">{ex.zh}</span> — {ex.py} · {ex.vi}
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <WordBrowser words={words} />
    </div>
  );
}
