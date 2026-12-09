import type { Metadata } from "next";

import { AccountPanel } from "@/components/account/AccountPanel";

export const metadata: Metadata = { title: "Tài khoản & đồng bộ · Hanzi Master" };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:py-10">
      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Tài khoản</h1>
        <p className="mt-1 text-sm text-ink-500">
          Đăng nhập để đồng bộ tiến độ học tập giữa điện thoại và máy tính.
        </p>
      </header>
      <AccountPanel />
    </div>
  );
}
