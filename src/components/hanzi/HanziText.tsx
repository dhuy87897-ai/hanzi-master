"use client";

import { cn } from "@/lib/utils";

/**
 * Hien thi mot doan tieng Trung theo 3 lop: chu Han, pinyin, nghia tieng Viet.
 * Dung chung cho khung chat va danh sach tu vung de luyen phan xa
 * (tat pinyin / nghia de nghe - doc thuoc).
 */
export function HanziText({
  zh,
  py,
  vi,
  showPinyin = true,
  showMeaning = true,
  size = "md",
  className,
}: {
  zh: string;
  py?: string;
  vi?: string;
  showPinyin?: boolean;
  showMeaning?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const hanziSize =
    size === "xl" ? "text-4xl" : size === "lg" ? "text-3xl" : size === "sm" ? "text-lg" : "text-2xl";
  const metaSize = size === "xl" || size === "lg" ? "text-sm" : "text-xs";

  return (
    <div className={cn("space-y-0.5", className)}>
      <p className={cn("hanzi font-medium text-ink-900", hanziSize)}>{zh}</p>
      {py && showPinyin ? (
        <p className={cn("pinyin font-medium text-brand-600", metaSize)}>{py}</p>
      ) : null}
      {vi && showMeaning ? (
        <p className={cn("text-ink-500", metaSize)}>{vi}</p>
      ) : null}
    </div>
  );
}
