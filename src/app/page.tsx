import Link from "next/link";
import {
  MessageCircle,
  GraduationCap,
  Mic,
  TrendingUp,
  ArrowRight,
  Flame,
  Star,
  Clock,
} from "lucide-react";

import { Surface, SectionTitle, StatTile } from "@/components/ui/Surface";
import { allScenarios, getLevelStats } from "@/core/data";

const QUICK_LINKS = [
  {
    href: "/chat",
    title: "Luyện giao tiếp",
    desc: "Kịch bản đời sống theo cấp HSK 1–4, có gợi ý trả lời.",
    icon: MessageCircle,
    tone: "text-brand-600 bg-brand-50",
  },
  {
    href: "/hsk",
    title: "Ôn thi HSK 1–4",
    desc: "Flashcard lặp lại ngắt quãng, bài tập nghe & điền từ.",
    icon: GraduationCap,
    tone: "text-score-fair bg-amber-50",
  },
  {
    href: "/pronounce",
    title: "Luyện phát âm",
    desc: "Ghi âm và chấm thanh điệu, từng âm tiết theo thời gian thực.",
    icon: Mic,
    tone: "text-score-poor bg-red-50",
  },
  {
    href: "/progress",
    title: "Tiến độ",
    desc: "Thống kê chuỗi ngày, XP, điểm chính xác theo từng cấp.",
    icon: TrendingUp,
    tone: "text-ink-700 bg-ink-100",
  },
];

export default function HomePage() {
  const stats = getLevelStats();
  const totalWords = stats.reduce((s, l) => s + l.count, 0);
  const totalSentences = stats.reduce((s, l) => s + l.sentences, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:py-12">
      <header className="mb-8">
        <p className="text-sm font-medium text-brand-600">Xin chào 👋</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink-900">
          Học tiếng Trung giao tiếp, luyện đến HSK 4
        </h1>
        <p className="mt-2 max-w-2xl text-ink-500">
          Luyện phản xa giao tiếp thực tế, ôn từ vựng theo chu kỳ lặp lại ngắt quãng, và sửa lỗi phát âm
          theo từng thanh điệu — tất cả trong một ứng dụng chạy được trên web lẫn điện thoại.
        </p>
      </header>

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Từ vựng" value={totalWords} tone="brand" />
        <StatTile label="Câu mẫu" value={totalSentences} />
        <StatTile label="Kịch bản" value={allScenarios.length} />
        <StatTile label="Cấp HSK" value={4} />
      </div>

      <section className="mb-8 grid gap-3 sm:grid-cols-2">
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-start gap-4 rounded-2xl border border-ink-100 bg-white/80 p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg"
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-[15px] font-semibold text-ink-900">
                  {item.title}
                  <ArrowRight className="h-4 w-4 text-ink-300 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="mt-1 block text-sm text-ink-500">{item.desc}</span>
              </span>
            </Link>
          );
        })}
      </section>

      <Surface>
        <SectionTitle
          title="Lộ trình HSK 1–4"
          subtitle="Bộ dữ liệu mẫu đã sẵn sàng, có thể mở rộng bằng file JSON bên ngoài."
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {stats.map((s) => (
            <Link
              key={s.level}
              href={`/hsk/${s.level}`}
              className="flex items-center justify-between rounded-xl border border-ink-100 px-4 py-3 transition-colors hover:border-brand-300 hover:bg-brand-50/40"
            >
              <div>
                <p className="font-semibold text-ink-900">HSK {s.level}</p>
                <p className="text-xs text-ink-500">
                  {s.count} từ · {s.sentences} câu · {s.grammar} điểm ngữ pháp
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-ink-300" />
            </Link>
          ))}
        </div>
      </Surface>

      <p className="mt-8 flex items-center gap-4 text-xs text-ink-400">
        <span className="inline-flex items-center gap-1">
          <Flame className="h-3.5 w-3.5 text-score-fair" /> Chuỗi ngày
        </span>
        <span className="inline-flex items-center gap-1">
          <Star className="h-3.5 w-3.5 text-brand-500" /> XP
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" /> Thời gian học
        </span>
        <span className="ml-auto">Phiên bản 0.1 · Phần 1 &amp; 2</span>
      </p>
    </div>
  );
}
