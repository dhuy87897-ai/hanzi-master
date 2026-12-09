"use client";

import { useEffect } from "react";

import { startAutoSync } from "@/core/sync/client";

/**
 * Bat dong bo tu dong: kiem tra phien dang nhap luc mo app va day tien do
 * len may chu khi co thay doi. Khong render gi -> khong anh huong giao dien.
 */
export function SyncManager() {
  useEffect(() => startAutoSync(), []);
  return null;
}
