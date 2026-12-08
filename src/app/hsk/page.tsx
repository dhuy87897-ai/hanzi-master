import Link from "next/link";
import { ArrowRight, BookOpen, Headphones, ListChecks } from "lucide-react";

import { Surface, StatTile } from "@/components/ui/Surface";
import { getLevelStats, getGrammar } from "@/core/data";

export const metadata = { title: "HSK 1–4 · Hanzi Master" };

export default function HskIndexPage() {
  const stats = getLevelStats();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:py-12">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Ôn thi HSK 1–4</h1>
        <p className="mt-1 text-ink-500">
          Chọn cấp độ để luyện từ vựng, câu mẫu và điểm ngữ pháp tương ứng.
        </p>
      </header>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <StatTile key={s.level} label={`HSK ${s.level}`} value={s.count} unit="từ" tone="brand" />
        ))}
      </div>

      <div className="grid gap-4">
        {stats.map((s) => {
          const grammar = getGrammar(s.level);
          return (
            <Surface key={s.level} className="!p-0 overflow-hidden">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-white">
                      {s.level}
                    </span>
                    <h2 className="text-lg font-semibold text-ink-900">HSK {s.level}</h2>
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-500">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4" /> {s.count} từ vựng
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Headphones className="h-4 w-4" /> {s.sentences} câu nghe
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ListChecks className="h-4 w-4" /> {grammar.length} điểm ngữ pháp
                    </span>
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {grammar.slice(0, 4).map((g) => (
                      <li
                        key={g.id}
                        className="rounded-md bg-ink-50 px-2 py-1 text-xs text-ink-500"
                      >
                        {g.title}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={`/hsk/${s.level}`}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
                >
                  Học HSK {s.level} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Surface>
          );
        })}
      </div>
    </div>
  );
}
