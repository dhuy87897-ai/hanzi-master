"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

/**
 * Error boundary phia client: bat loi runtime va hien thi bang tieng Viet
 * thay vi thong bao mac dinh cua Next.js.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Hanzi Master] loi giao dien:", error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center lg:py-24">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
        <AlertTriangle className="h-7 w-7" />
      </span>
      <h1 className="mt-5 text-2xl font-bold tracking-tight text-ink-900">
        Có lỗi xảy ra
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-500">
        Ứng dụng gặp lỗi tạm thời. Bạn có thể thử lại, hoặc quay về trang chủ để tiếp tục
        học. Dữ liệu tiến độ của bạn vẫn được giữ nguyên.
      </p>
      {error.digest ? (
        <p className="mt-2 font-mono text-xs text-ink-400">Mã lỗi: {error.digest}</p>
      ) : null}

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
        >
          <RotateCcw className="h-4 w-4" /> Thử lại
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-600"
        >
          <Home className="h-4 w-4" /> Về trang chủ
        </Link>
      </div>
    </div>
  );
}
