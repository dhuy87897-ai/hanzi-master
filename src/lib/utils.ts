import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Gop class Tailwind, uu tien class cuoi cung (dung cho bien the trang thai). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Lam tron 1 chu so thuc den 2 chu so thap phan. */
export function round(n: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

/** Gioi han gia tri trong khoang [min, max]. */
export function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}

/** Dinh dang phan tram cho UI. */
export function formatPercent(value: number): string {
  return `${Math.round(clamp(value, 0, 100))}%`;
}
