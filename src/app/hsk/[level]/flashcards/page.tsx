import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { FlashcardSrs } from "@/components/hsk/FlashcardSrs";
import { getWords } from "@/core/data";
import type { HSKLevel } from "@/core/types";

export function generateStaticParams() {
  return [{ level: "1" }, { level: "2" }, { level: "3" }, { level: "4" }];
}

export default async function FlashcardPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = Number(raw) as HSKLevel;
  if (![1, 2, 3, 4].includes(level)) notFound();
  const words = getWords(level);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 lg:py-10">
      <Link
        href={`/hsk/${level}`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-ink-500 transition-colors hover:text-brand-600"
      >
        <ChevronLeft className="h-4 w-4" /> Về HSK {level}
      </Link>

      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">
          Flashcard HSK {level}
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          Ôn tập lặp lại ngắt quãng: thẻ đến hạn được đưa lên trước, quên thì quay lại sau 10 phút.
        </p>
      </header>

      <FlashcardSrs words={words} />
    </div>
  );
}
