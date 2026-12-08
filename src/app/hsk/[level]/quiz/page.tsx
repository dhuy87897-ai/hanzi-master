import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { QuizEngine } from "@/components/hsk/QuizEngine";
import { getWords, allSentences } from "@/core/data";
import type { HSKLevel } from "@/core/types";

export function generateStaticParams() {
  return [{ level: "1" }, { level: "2" }, { level: "3" }, { level: "4" }];
}

export default async function QuizPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = Number(raw) as HSKLevel;
  if (![1, 2, 3, 4].includes(level)) notFound();
  const words = getWords(level);
  const sentences = allSentences.filter((s) => s.level === level);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 lg:py-10">
      <Link
        href={`/hsk/${level}`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-ink-500 transition-colors hover:text-brand-600"
      >
        <ChevronLeft className="h-4 w-4" /> Về HSK {level}
      </Link>

      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Luyện tập HSK {level}</h1>
        <p className="mt-1 text-sm text-ink-500">
          10 câu ngẫu nhiên: nghĩa, nghe, điền từ, xếp câu và dịch nghĩa.
        </p>
      </header>

      <QuizEngine words={words} sentences={sentences} questionCount={10} />
    </div>
  );
}
