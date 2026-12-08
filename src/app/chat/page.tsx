import Link from "next/link";
import { ArrowRight, Clock, Signal } from "lucide-react";

import { Surface } from "@/components/ui/Surface";
import { allScenarios } from "@/core/data";
import type { HSKLevel } from "@/core/types";

export const metadata = { title: "Luyện giao tiếp · Hanzi Master" };

const LEVEL_LABEL: Record<HSKLevel, string> = {
  1: "HSK 1–2",
  2: "HSK 2–3",
  3: "HSK 3–4",
  4: "HSK 4",
};

export default function ChatIndexPage() {
  const grouped = ([1, 2, 3, 4] as HSKLevel[])
    .map((level) => ({
      level,
      items: allScenarios.filter((s) => s.level === level),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:py-12">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Luyện giao tiếp</h1>
        <p className="mt-1 max-w-2xl text-ink-500">
          Chọn một tình huống thực tế. Mỗi kịch bản có lời thoại mẫu, gợi ý trả lời và giải thích
          ngữ pháp ngắn gọn ngay trong khung chat.
        </p>
      </header>

      <div className="space-y-8">
        {grouped.map((group) => (
          <section key={group.level}>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-400">
              {LEVEL_LABEL[group.level]}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {group.items.map((sc) => (
                <Link key={sc.id} href={`/chat/${sc.id}`} className="group">
                  <Surface className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-brand-200">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="hanzi text-lg font-medium text-ink-900">{sc.titleZh}</p>
                        <p className="mt-0.5 text-sm font-medium text-ink-700">{sc.title}</p>
                      </div>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-ink-500">{sc.description}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-400">
                      <span className="inline-flex items-center gap-1">
                        <Signal className="h-3.5 w-3.5" /> {sc.difficulty}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {sc.estimatedMinutes} phút
                      </span>
                      <span className="rounded-md bg-ink-50 px-1.5 py-0.5">{sc.keyWords.length} từ khoá</span>
                    </div>
                  </Surface>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
