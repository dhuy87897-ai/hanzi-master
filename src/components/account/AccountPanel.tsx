"use client";

/**
 * Panel tai khoan: dang ky / dang nhap + trang thai dong bo tien do.
 *
 * - Ban build tinh (khong may chu): hien thi huong dan thay vi form.
 * - Da dang nhap: hien thi thong tin, nut dong bo ngay va dang xuat.
 */

import { useEffect, useState } from "react";
import { Cloud, CloudOff, LogIn, LogOut, RefreshCw, UserPlus } from "lucide-react";

import {
  fetchMe,
  isServerAvailable,
  signIn,
  signOut,
  signUp,
  syncNow,
} from "@/core/sync/client";
import { useAccountStore } from "@/core/store/account";
import { useProgressStore } from "@/core/store/progress";
import { cn } from "@/lib/utils";

type Mode = "signin" | "signup";

function formatTime(at: number | null): string {
  if (!at) return "chưa đồng bộ";
  return new Date(at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

export function AccountPanel() {
  const account = useAccountStore();
  const xp = useProgressStore((s) => s.xp);
  const streak = useProgressStore((s) => s.streak);
  const learned = useProgressStore((s) => s.learnedWordIds.length);

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (account.status !== "idle") return;
    void (async () => {
      account.setStatus("checking");
      const user = await fetchMe();
      account.setUser(user);
    })();
    // Chi chay mot lan khi mo trang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isServerAvailable()) {
    return (
      <div className="rounded-xl border border-ink-100 bg-white/80 p-5">
        <div className="flex items-center gap-2 text-ink-800">
          <CloudOff className="h-5 w-5 text-ink-400" />
          <h2 className="text-base font-semibold">Tài khoản cần có máy chủ</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">
          Bản đang mở là <strong>bản web tĩnh</strong>: mọi thứ chạy ngay trong trình
          duyệt nên không có nơi lưu tài khoản. Hãy chạy ứng dụng có máy chủ
          (<code className="rounded bg-ink-50 px-1 py-0.5 text-xs">npm run build &amp;&amp; npm start</code>)
          để dùng tính năng đồng bộ tiến độ qua tài khoản.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">
          Hiện tại tiến độ vẫn được lưu trên thiết bị này bằng localStorage — không mất khi
          tải lại trang.
        </p>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (mode === "signup") {
        if (password.length < 8) throw new Error("Mật khẩu phải có ít nhất 8 ký tự.");
        const user = await signUp(email, password, name);
        account.setUser(user);
        setMessage({ type: "ok", text: "Đã tạo tài khoản. Tiến độ đang được đồng bộ lên." });
      } else {
        const user = await signIn(email, password);
        account.setUser(user);
        setMessage({ type: "ok", text: "Đăng nhập thành công." });
      }
      await syncNow();
      setEmail("");
      setPassword("");
      setName("");
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Không thực hiện được.",
      });
    } finally {
      setBusy(false);
    }
  };

  const doSync = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await syncNow();
      setMessage({
        type: "ok",
        text: result.changed ? "Đã đồng bộ tiến độ mới nhất." : "Tiến độ đã ở trạng thái mới nhất.",
      });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Không đồng bộ được.",
      });
    } finally {
      setBusy(false);
    }
  };

  const doSignOut = async () => {
    setBusy(true);
    try {
      await signOut();
      account.setUser(null);
      account.setLastSyncAt(null);
      setMessage({ type: "ok", text: "Đã đăng xuất. Tiến độ vẫn còn trên thiết bị này." });
    } finally {
      setBusy(false);
    }
  };

  if (account.status === "checking") {
    return (
      <div className="rounded-xl border border-ink-100 bg-white/80 p-5 text-sm text-ink-500">
        Đang kiểm tra phiên đăng nhập…
      </div>
    );
  }

  if (account.user) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-ink-100 bg-white/80 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-base font-semibold text-ink-900">{account.user.name}</p>
              <p className="truncate text-sm text-ink-500">{account.user.email}</p>
            </div>
            <span className="shrink-0 rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
              Đã đăng nhập
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-ink-50 px-2 py-2">
              <dt className="text-xs text-ink-500">XP</dt>
              <dd className="text-lg font-semibold text-ink-900">{xp}</dd>
            </div>
            <div className="rounded-lg bg-ink-50 px-2 py-2">
              <dt className="text-xs text-ink-500">Chuỗi ngày</dt>
              <dd className="text-lg font-semibold text-ink-900">{streak}</dd>
            </div>
            <div className="rounded-lg bg-ink-50 px-2 py-2">
              <dt className="text-xs text-ink-500">Từ đã học</dt>
              <dd className="text-lg font-semibold text-ink-900">{learned}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-ink-100 bg-white/80 p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-ink-700">
            <Cloud className="h-4 w-4 text-brand-500" />
            Đồng bộ tiến độ
            <span className="ml-auto text-xs font-normal text-ink-400">
              Lần cuối: {formatTime(account.lastSyncAt)}
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">
            Tiến độ được lưu trên tài khoản và tự động gộp giữa các thiết bị. Học trên
            điện thoại rồi mở máy tính sẽ vẫn giữ nguyên — không mất dữ liệu.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={doSync}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-600 disabled:opacity-60"
            >
              <RefreshCw className={cn("h-4 w-4", account.syncing && "animate-spin")} />
              Đồng bộ ngay
            </button>
            <button
              type="button"
              onClick={doSignOut}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-600 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" /> Đăng xuất
            </button>
          </div>
        </div>

        {message ? (
          <p
            className={cn(
              "rounded-xl border px-4 py-3 text-sm",
              message.type === "ok"
                ? "border-brand-200 bg-brand-50 text-brand-700"
                : "border-red-200 bg-red-50 text-red-600",
            )}
          >
            {message.text}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-ink-100 bg-white/80 p-5">
        <div className="mb-4 flex rounded-xl border border-ink-100 bg-white p-1">
          {(
            [
              ["signin", "Đăng nhập"],
              ["signup", "Đăng ký"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setMode(key);
                setMessage(null);
              }}
              className={cn(
                "flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                mode === key ? "bg-brand-500 text-white" : "text-ink-500 hover:bg-ink-50",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" ? (
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink-700">Tên hiển thị</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Lan"
                className="w-full rounded-xl border border-ink-100 bg-white px-3 py-2 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              />
            </label>
          ) : null}

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink-700">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@vidu.com"
              className="w-full rounded-xl border border-ink-100 bg-white px-3 py-2 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink-700">Mật khẩu</span>
            <input
              type="password"
              required
              minLength={mode === "signup" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "Ít nhất 8 ký tự" : "••••••••"}
              className="w-full rounded-xl border border-ink-100 bg-white px-3 py-2 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600 disabled:opacity-60"
          >
            {mode === "signup" ? (
              <>
                <UserPlus className="h-4 w-4" /> Tạo tài khoản
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" /> Đăng nhập
              </>
            )}
          </button>
        </form>

        {message ? (
          <p
            className={cn(
              "mt-3 rounded-xl border px-4 py-3 text-sm",
              message.type === "ok"
                ? "border-brand-200 bg-brand-50 text-brand-700"
                : "border-red-200 bg-red-50 text-red-600",
            )}
          >
            {message.text}
          </p>
        ) : null}
      </div>

      <p className="text-xs leading-relaxed text-ink-400">
        Tài khoản chỉ dùng để lưu tiến độ học tập. Mật khẩu được băm bằng scrypt trên máy
        chủ và không bao giờ được lưu dạng rõ.
      </p>
    </div>
  );
}
