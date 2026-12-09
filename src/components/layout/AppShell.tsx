"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MessageCircle,
  GraduationCap,
  Mic,
  TrendingUp,
  Flame,
  Star,
  Bookmark,
  UserCircle,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useProgressStore } from "@/core/store/progress";
import { useAccountStore } from "@/core/store/account";
import { SyncManager } from "@/components/layout/SyncManager";

/** Cac muc dieu huong chinh cua ung dung. */
const NAV_ITEMS = [
  { href: "/chat", label: "Giao tiếp", short: "Giao tiếp", icon: MessageCircle },
  { href: "/hsk", label: "HSK 1–4", short: "HSK", icon: GraduationCap },
  { href: "/notebook", label: "Sổ từ vựng", short: "Sổ từ", icon: Bookmark },
  { href: "/pronounce", label: "Luyện phát âm", short: "Phát âm", icon: Mic },
  { href: "/progress", label: "Tiến độ", short: "Tiến độ", icon: TrendingUp },
] as const;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

/**
 * Khung chung cua toan bo trang: thanh dieu huong ben trai (desktop),
 * thanh tab duoi (mobile) va vung noi dung.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const streak = useProgressStore((s) => s.streak);
  const xp = useProgressStore((s) => s.xp);
  const accountUser = useAccountStore((s) => s.user);

  return (
    <div className="min-h-dvh lg:flex">
      {/* ---- Thanh ben (desktop) ---- */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-ink-100 lg:bg-white/70 lg:backdrop-blur">
        <div className="flex items-center gap-2.5 px-6 py-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-lg font-bold text-white shadow-card">
            汉
          </div>
          <div className="leading-tight">
            <p className="text-[15px] font-semibold text-ink-900">Hanzi Master</p>
            <p className="text-xs text-ink-400">Học tiếng Trung & ôn HSK</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-50 text-brand-700"
                    : "text-ink-600 hover:bg-ink-50 hover:text-ink-900",
                )}
              >
                <Icon className={cn("h-[18px] w-[18px]", active && "text-brand-600")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="m-3 rounded-xl border border-ink-100 bg-ink-50/60 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink-700">
              <Flame className="h-4 w-4 text-score-fair" /> Chuỗi ngày
            </span>
            <span className="font-semibold text-ink-900">{streak}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink-700">
              <Star className="h-4 w-4 text-brand-500" /> XP
            </span>
            <span className="font-semibold text-ink-900">{xp}</span>
          </div>
        </div>

        {/* Lien ket tai khoan (desktop) */}
        <Link
          href="/account"
          className={cn(
            "mx-3 mb-4 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
            isActive(pathname, "/account")
              ? "bg-brand-50 text-brand-700"
              : "text-ink-500 hover:bg-ink-50 hover:text-ink-900",
          )}
        >
          <UserCircle className="h-[18px] w-[18px]" />
          <span className="min-w-0 flex-1 truncate">
            {accountUser ? accountUser.email : "Tài khoản"}
          </span>
        </Link>
      </aside>

      {/* ---- Vung noi dung ---- */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Thanh tren (mobile) */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-100 bg-white/85 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/chat" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-white">
              汉
            </div>
            <span className="text-sm font-semibold text-ink-900">Hanzi Master</span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 font-medium text-ink-600">
              <Flame className="h-4 w-4 text-score-fair" /> {streak}
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-ink-600">
              <Star className="h-4 w-4 text-brand-500" /> {xp}
            </span>
            <Link
              href="/account"
              aria-label="Tài khoản"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-ink-50 hover:text-brand-600"
            >
              <UserCircle className="h-5 w-5" />
            </Link>
          </div>
        </header>

        <main className="min-w-0 flex-1 pb-24 lg:pb-0">{children}</main>

        {/* Dong bo tien do qua tai khoan (khong render gi) */}
        <SyncManager />

        {/* Thanh tab duoi (mobile) */}
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 pb-safe backdrop-blur lg:hidden">
          <div className="grid grid-cols-5">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-medium transition-colors",
                    active ? "text-brand-600" : "text-ink-400",
                  )}
                >
                  <Icon className={cn("h-5 w-5", active && "stroke-[2.4]")} />
                  <span className="truncate">{item.short}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
