import Link from "next/link";
import { ArrowRight, GraduationCap, Home } from "lucide-react";

/**
 * Trang 404 tieng Viet.
 * Next.js mac dinh tra ve trang loi tieng Anh - khong nhat quan voi giao dien.
 */
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center lg:py-24">
      <p className="hanzi text-6xl font-bold text-brand-500">404</p>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink-900">
        Không tìm thấy trang này
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-500">
        Đường dẫn có thể bị sai chính tả, hoặc nội dung này chưa có trong bộ dữ liệu
        HSK 1–4. Bạn có thể quay lại trang chủ hoặc tra cứu từ vựng.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
        >
          <Home className="h-4 w-4" /> Về trang chủ
        </Link>
        <Link
          href="/hsk"
          className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-600"
        >
          <GraduationCap className="h-4 w-4" /> Tra cứu HSK 1–4
        </Link>
        <Link
          href="/chat"
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-500 transition-colors hover:bg-ink-50 hover:text-brand-600"
        >
          Luyện giao tiếp <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
