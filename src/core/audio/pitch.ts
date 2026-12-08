/**
 * Trich xuat tan so co ban (F0) tu tin hieu giong noi.
 *
 * Thuat toan YIN (de Cheveigne & Kawahara, 2002):
 *   1. Ham khac biet d(tau) = sum (x[j] - x[j+tau])^2
 *   2. Chu hoa bang trung binh luy tien d'(tau) = d(tau) / ((1/tau) * sum d(j))
 *   3. Tim tau nho nhat co d'(tau) < nguong, roi dua ve cuc bo toi tru
 *   4. Noi suy parabolic de lay vi tri chinh xac -> F0 = sampleRate / tau
 *
 * YIN chon hon autocorrelation thuong o vung tan so thap (gio nam)
 * va on dinh hon o vung cao (gio nu).
 */

import type { PitchPoint } from "@/core/types";

export interface PitchOptions {
  /** Tan so mau (Hz). */
  sampleRate: number;
  /** Do dai khung phan tich (mau). */
  windowSize?: number;
  /** Buoc nhay giua cac khung (mau). */
  hopSize?: number;
  /** Nguong d'(tau) cua YIN - nho hon => chinh xac hon, nhung de fail hon. */
  threshold?: number;
  /** F0 thap nhat (Hz). */
  minF0?: number;
  /** F0 cao nhat (Hz). */
  maxF0?: number;
}

/** Mot khung phan tich duoc rut gon. */
export interface PitchFrame {
  /** Thoi gian bat dau cua khung (giay). */
  time: number;
  /** Tan so co ban (Hz), null neu khung khong phaii voiced. */
  f0: number | null;
  /** Nang luong RMS chuan hoa 0..1. */
  energy: number;
  /** Bien do RMS thuc (truoc khi chuan hoa). */
  rms: number;
}

/**
 * Uoc luong F0 cua mot khung mau bang YIN.
 * @return Tan so co ban (Hz) hoac null neu khung khong voiced.
 */
export function yinPitch(
  buffer: Float32Array,
  sampleRate: number,
  threshold = 0.15,
  minF0 = 60,
  maxF0 = 500,
): number | null {
  const tauMin = Math.max(2, Math.floor(sampleRate / maxF0));
  const tauMax = Math.min(Math.floor(sampleRate / minF0), buffer.length - 1);
  if (tauMax <= tauMin) return null;

  // 1. Ham khac biet
  const d = new Float32Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let sum = 0;
    const limit = buffer.length - tau;
    for (let j = 0; j < limit; j++) {
      const diff = buffer[j] - buffer[j + tau];
      sum += diff * diff;
    }
    d[tau] = sum;
  }

  // 2. Chu hoa trung binh luy tien
  const dp = new Float32Array(tauMax + 1);
  dp[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    runningSum += d[tau];
    dp[tau] = d[tau] * (tau / (runningSum || 1));
  }

  // 3. Tim tau nho nhat duoi nguong, roi dua ve cuc bo toi tru
  let tauEstimate = -1;
  for (let tau = tauMin; tau <= tauMax; tau++) {
    if (dp[tau] < threshold) {
      while (tau + 1 <= tauMax && dp[tau + 1] < dp[tau]) tau++;
      tauEstimate = tau;
      break;
    }
  }
  // Neu khong duoi nguong, lay cuc bo toi tru toan cuc
  if (tauEstimate === -1) {
    let best = tauMin;
    for (let tau = tauMin; tau <= tauMax; tau++) {
      if (dp[tau] < dp[best]) best = tau;
    }
    if (dp[best] > 0.6) return null; // qua nhieu nhieu -> khong phai voiced
    tauEstimate = best;
  }

  // 4. Noi suy parabolic quanh cuc toi tru
  let refined = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < tauMax) {
    const s0 = dp[tauEstimate - 1];
    const s1 = dp[tauEstimate];
    const s2 = dp[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-9) {
      refined = tauEstimate + (s2 - s0) / denom;
    }
  }

  const f0 = sampleRate / refined;
  if (f0 < minF0 || f0 > maxF0) return null;
  return f0;
}

/**
 * Tinh duong cong cao do cho cao ban ghi.
 * @param samples Duong mau mono
 * @param options Tham so phan tich
 */
export function analyzePitchTrack(
  samples: Float32Array,
  options: PitchOptions,
): PitchFrame[] {
  const {
    sampleRate,
    windowSize = 1024,
    hopSize = 160,
    threshold = 0.15,
    minF0 = 60,
    maxF0 = 500,
  } = options;

  const frames: PitchFrame[] = [];
  if (samples.length < windowSize) return frames;

  for (let start = 0; start + windowSize <= samples.length; start += hopSize) {
    const frame = samples.subarray(start, start + windowSize);

    let sumSquares = 0;
    for (let i = 0; i < frame.length; i++) sumSquares += frame[i] * frame[i];
    const rms = Math.sqrt(sumSquares / frame.length);

    const f0 = rms > 0.005 ? yinPitch(frame, sampleRate, threshold, minF0, maxF0) : null;

    frames.push({
      time: start / sampleRate,
      f0,
      rms,
      energy: 0, // chuan hoa sau
    });
  }

  // Chuan hoa nang luong theo dinh cua ca ban ghi
  const peak = frames.reduce((m, f) => Math.max(m, f.rms), 0);
  if (peak > 0) {
    for (const f of frames) f.energy = f.rms / peak;
  }

  return frames;
}

/** Chuyen danh sach khung thanh duong cong PitchPoint de ve bieu do. */
export function framesToPitchPoints(frames: PitchFrame[]): PitchPoint[] {
  return frames.map((f) => ({
    t: f.time,
    f0: f.f0,
    energy: f.energy,
  }));
}

/**
 * Loc bo qua cac diem la "outlier" (nhay vot) bang bo loc median 5 diem.
 * @param f0s Chuoi F0 (Hz), null = khong voiced
 */
export function smoothF0(f0s: (number | null)[]): (number | null)[] {
  const out: (number | null)[] = [];
  for (let i = 0; i < f0s.length; i++) {
    const window: number[] = [];
    for (let j = i - 2; j <= i + 2; j++) {
      const v = f0s[j];
      if (typeof v === "number" && v > 0) window.push(v);
    }
    const cur = f0s[i];
    if (typeof cur !== "number") {
      out.push(null);
      continue;
    }
    if (window.length < 3) {
      out.push(cur);
      continue;
    }
    window.sort((a, b) => a - b);
    const median = window[Math.floor(window.length / 2)];
    // Neu diem hien tai lech qua nhieu so voi median -> lay median
    out.push(Math.abs(cur - median) / median > 0.25 ? median : cur);
  }
  return out;
}

/** Quy doi F0 sang "nua pham" (semitone) so voi cao do trung vi cua ca cau. */
export function toSemitones(f0s: number[], referenceHz: number): number[] {
  if (!referenceHz || referenceHz <= 0) return f0s.map(() => 0);
  return f0s.map((f) => 12 * Math.log2(f / referenceHz));
}
