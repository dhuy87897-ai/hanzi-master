"use client";

/**
 * Trang thai tai khoan (phia trinh duyet).
 * Khong luu vao localStorage: phien dang nhap do cookie httpOnly cua may chu
 * quan ly, khong nen ghi vao bo dem cua trinh duyet.
 */

import { create } from "zustand";

/** Thong tin nguoi dung dang dang nhap. */
export interface AccountUser {
  id: string;
  email: string;
  name: string;
}

export type AccountStatus = "idle" | "checking" | "signed-out" | "signed-in" | "error";

interface AccountState {
  user: AccountUser | null;
  status: AccountStatus;
  /** Dang dong bo hay khong. */
  syncing: boolean;
  /** Thoi diem dong bo gan nhat (ms). */
  lastSyncAt: number | null;
  /** Thong bao loi gan nhat. */
  error: string | null;

  setUser: (user: AccountUser | null) => void;
  setStatus: (status: AccountStatus) => void;
  setSyncing: (syncing: boolean) => void;
  setLastSyncAt: (at: number | null) => void;
  setError: (error: string | null) => void;
}

export const useAccountStore = create<AccountState>()((set) => ({
  user: null,
  status: "idle",
  syncing: false,
  lastSyncAt: null,
  error: null,

  setUser: (user) => set({ user, status: user ? "signed-in" : "signed-out" }),
  setStatus: (status) => set({ status }),
  setSyncing: (syncing) => set({ syncing }),
  setLastSyncAt: (lastSyncAt) => set({ lastSyncAt }),
  setError: (error) => set({ error }),
}));
