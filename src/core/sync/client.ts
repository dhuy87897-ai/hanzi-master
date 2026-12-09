"use client";

/**
 * Lop giao tiep voi may chu cho tai khoan + dong bo tien do.
 *
 * Chay hoan toan tren trinh duyet: khong co API key, khong co thu vien ngoai.
 * Khi dang nhap, app keo tien do tu may chu, GOP voi tien do cuc bo
 * (khong ghi de), roi day ban da gop len lai.
 */

import { useAccountStore, type AccountUser } from "@/core/store/account";
import { useProgressStore } from "@/core/store/progress";

import { mergeProgress, readSyncedProgress, sameProgress } from "./merge";
import type { SyncedProgress } from "./types";

/** Ban build tinh khong co may chu -> khong co tai khoan. */
export function isServerAvailable(): boolean {
  return process.env.NEXT_PUBLIC_STATIC_ONLY !== "1";
}

async function jsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "same-origin",
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Máy chủ trả về lỗi ${res.status}`);
  return data;
}

/** Lay nguoi dung hien tai tu cookie phien. */
export async function fetchMe(): Promise<AccountUser | null> {
  if (!isServerAvailable()) return null;
  try {
    const res = await fetch("/api/auth/me", { credentials: "same-origin" });
    if (!res.ok) return null;
    const data = (await res.json()) as { user: AccountUser | null };
    return data.user ?? null;
  } catch {
    return null;
  }
}

/** Tao tai khoan moi. */
export async function signUp(email: string, password: string, name: string): Promise<AccountUser> {
  const data = await jsonRequest<{ user: AccountUser }>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password, name }),
  });
  return data.user;
}

/** Dang nhap. */
export async function signIn(email: string, password: string): Promise<AccountUser> {
  const data = await jsonRequest<{ user: AccountUser }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return data.user;
}

/** Dang xuat. */
export async function signOut(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
}

/** Doc phan tien do co the dong bo tu store. */
export function localProgress(): SyncedProgress {
  return readSyncedProgress(useProgressStore.getState() as Partial<SyncedProgress>);
}

/**
 * Co danh dau khi store dang duoc cap nhat boi chinh lop dong bo,
 * de khong phat sinh them mot lan day len may chu khong can thiet.
 */
let applyingFromSync = false;

/** Ghi tien do da gop nguoc lai vao store. */
export function applyProgress(progress: SyncedProgress): void {
  applyingFromSync = true;
  useProgressStore.setState({
    xp: progress.xp,
    streak: progress.streak,
    lastActiveDate: progress.lastActiveDate,
    totalMinutes: progress.totalMinutes,
    learnedWordIds: progress.learnedWordIds,
    savedWordIds: progress.savedWordIds,
    srsCards: progress.srsCards,
    pronunciationAttempts: progress.pronunciationAttempts,
    pronunciationScores: progress.pronunciationScores,
    conversationSessions: progress.conversationSessions,
  } as never);
  applyingFromSync = false;
}

/** Day tien do len may chu (may chu tu gop them). */
export async function pushProgress(progress: SyncedProgress): Promise<SyncedProgress> {
  const data = await jsonRequest<{ progress: SyncedProgress }>("/api/sync", {
    method: "POST",
    body: JSON.stringify({ progress }),
  });
  return data.progress;
}

/** Ket qua dong bo. */
export interface SyncResult {
  /** Da co thay doi gi hay khong. */
  changed: boolean;
  /** Ban tien do sau khi gop. */
  progress: SyncedProgress;
}

/**
 * Dong bo hai chieu: keo tu may chu, gop voi cuc bo, day lai.
 * Khong bao gio mat tien do cua nguoi hoc.
 */
export async function syncNow(): Promise<SyncResult> {
  const account = useAccountStore.getState();
  account.setSyncing(true);
  account.setError(null);
  try {
    const local = localProgress();
    const data = await jsonRequest<{ progress: SyncedProgress | null }>("/api/sync", {
      method: "GET",
    });
    const server = data.progress ?? null;
    const merged = mergeProgress(server, local);

    // Day len may chu neu may chu chua co ban day du.
    let final = merged;
    if (!server || !sameProgress(server, merged)) {
      final = await pushProgress(merged);
    }

    // Ghi nguoc lai store khi khac voi ban cuc bo (thiết bị mới, hoặc may chu
    // da co tien do hon). Luon so voi ban CUC BO, vi do la thu chung nghien.
    if (!sameProgress(local, final)) applyProgress(final);

    account.setLastSyncAt(Date.now());
    return { changed: !sameProgress(local, final), progress: final };
  } catch (e) {
    account.setError(e instanceof Error ? e.message : "Không đồng bộ được.");
    throw e;
  } finally {
    account.setSyncing(false);
  }
}

/**
 * Tu dong dong bo: kiem tra phien luc mo app, va day len khi tien do thay doi.
 * @returns Ham de dung.
 */
export function startAutoSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastPushed = "";

  const push = async () => {
    const account = useAccountStore.getState();
    if (account.status !== "signed-in") return;
    const local = localProgress();
    const fingerprint = JSON.stringify(local);
    if (fingerprint === lastPushed) return;
    lastPushed = fingerprint;
    try {
      const merged = await pushProgress(local);
      if (!sameProgress(merged, local)) {
        applyProgress(merged);
        lastPushed = JSON.stringify(merged);
      }
    } catch {
      // Mat mang: thu lai lan sau.
      lastPushed = "";
    }
  };

  const unsubscribe = useProgressStore.subscribe(() => {
    if (applyingFromSync) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void push(), 4000);
  });

  void (async () => {
    const account = useAccountStore.getState();
    account.setStatus("checking");
    const user = await fetchMe();
    if (user) {
      account.setUser(user);
      try {
        await syncNow();
      } catch {
        // Khong ket noi duoc van dung app binh thuong.
      }
    } else {
      account.setStatus("signed-out");
    }
  })();

  return () => {
    unsubscribe();
    if (timer) clearTimeout(timer);
  };
}
