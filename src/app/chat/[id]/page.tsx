import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Target } from "lucide-react";

import { ScenarioPlayer } from "@/components/chat/ScenarioPlayer";
import { getScenario, allScenarios } from "@/core/data";

export function generateStaticParams() {
  return allScenarios.map((s) => ({ id: s.id }));
}

export default async function ChatScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const scenario = getScenario(id);
  if (!scenario) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 lg:py-10">
      <Link
        href="/chat"
        className="mb-4 inline-flex items-center gap-1 text-sm text-ink-500 transition-colors hover:text-brand-600"
      >
        <ChevronLeft className="h-4 w-4" /> Danh sách kịch bản
      </Link>

      <header className="mb-5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="hanzi text-2xl font-bold tracking-tight text-ink-900">{scenario.titleZh}</h1>
          <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
            HSK {scenario.level}
          </span>
        </div>
        <p className="mt-1 text-ink-600">{scenario.title}</p>
        <p className="mt-2 flex items-start gap-1.5 text-sm text-ink-500">
          <Target className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
          {scenario.goal}
        </p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {scenario.keyWords.map((k) => (
            <li key={k} className="rounded-md bg-ink-50 px-2 py-1 text-xs text-ink-600">
              {k}
            </li>
          ))}
        </ul>
      </header>

      <ScenarioPlayer scenario={scenario} />
    </div>
  );
}
