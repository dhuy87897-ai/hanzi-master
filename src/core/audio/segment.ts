/**
 * Tach am tiet va tim cac doan "voiced" trong ban ghi giong noi.
 *
 * Chi tieng Trung: 1 chu Han = 1 am tiet. Voi tieng Trung lien mach,
 * ranh giroi giua cac am tiet thuong khong phai la khoang lang hoan toan,
 * nen ta dung phan giai vung nang luong + duong cong F0.
 */

import type { PitchFrame } from "./pitch";

/** Mot am tiet duoc tach ra. */
export interface AudioSyllable {
  /** Chi so thu tu (0-based). */
  index: number;
  /** Thoi gian bat dau (giay). */
  start: number;
  /** Thoi gian ket thuc (giay). */
  end: number;
  /** F0 trung vi trong am tiet (Hz). */
  medianF0: number;
  /** Do dai (giay). */
  duration: number;
  /** Nang luong trung binh 0..1. */
  energy: number;
  /** Cac diem F0 trong am tiet (Hz). */
  f0s: number[];
}

export interface SegmentOptions {
  /** Nguong nang luong toi thieu (so voi dinh). */
  energyThreshold?: number;
  /** Do dai toi thieu cua mot am tiet (giay). */
  minSyllableDuration?: number;
  /** Khoang lang toi da de tach (giay). */
  silenceGap?: number;
  /** Do dai toi da cua mot am tiet (giay) - dung de tach nho. */
  maxSyllableDuration?: number;
  /** So am tiet mong doi (dung de chuan hoa lai so doan tach duoc). */
  expectedCount?: number;
}

/**
 * Tach ban ghi thanh cac am tiet.
 * @param frames Chuoi khung pitch + nang luong
 */
export function segmentSyllables(
  frames: PitchFrame[],
  options: SegmentOptions = {},
): AudioSyllable[] {
  const {
    energyThreshold = 0.12,
    minSyllableDuration = 0.06,
    silenceGap = 0.055,
    maxSyllableDuration = 0.55,
  } = options;

  if (!frames.length) return [];

  // 1. Danh dau khung "co tieng" (voiced + du nang luong)
  const voiced = frames.map((f) => f.f0 !== null && f.energy >= energyThreshold);

  // 2. Gom cac khung lien tiep thanh doan
  const groups: number[][] = [];
  let current: number[] = [];
  let silentRun = 0;

  for (let i = 0; i < frames.length; i++) {
    if (voiced[i]) {
      current.push(i);
      silentRun = 0;
    } else if (current.length > 0) {
      silentRun++;
      // Khoang lang du lau -> dong doan
      if (silentRun * frameStep(frames) >= silenceGap) {
        groups.push(current);
        current = [];
        silentRun = 0;
      }
    }
  }
  if (current.length) groups.push(current);

  // 3. Loc doan qua ngan / qua dai, tach nho doan dai
  const syllables: AudioSyllable[] = [];
  for (const group of groups) {
    if (group.length === 0) continue;
    const start = frames[group[0]].time;
    const end = frames[group[group.length - 1]].time;
    const duration = end - start;

    if (duration < minSyllableDuration) continue;

    if (duration > maxSyllableDuration) {
      // Tach thanh nhieu am tiet: dung cac diem lom nang luong trong doan
      const parts = splitLongGroup(group, frames, maxSyllableDuration);
      for (const part of parts) {
        const s = buildSyllable(part, frames, syllables.length);
        if (s) syllables.push(s);
      }
    } else {
      const s = buildSyllable(group, frames, syllables.length);
      if (s) syllables.push(s);
    }
  }

  return syllables;
}

/** Buoc nhay giua cac khung (giay). */
function frameStep(frames: PitchFrame[]): number {
  if (frames.length < 2) return 0.01;
  return frames[1].time - frames[0].time;
}

/** Tach mot doan voiced dai thanh nhieu am tiet tai cac diem lom nang luong. */
function splitLongGroup(
  group: number[],
  frames: PitchFrame[],
  maxDuration: number,
): number[][] {
  const step = frameStep(frames);
  const needed = Math.ceil(maxDuration / step);
  const parts: number[][] = [];
  let current: number[] = [];

  for (let i = 0; i < group.length; i++) {
    current.push(group[i]);
    const atEnd = i === group.length - 1;
    // Tim diem lom trong cua so toi da
    const lookBack = current.slice(Math.max(0, current.length - needed));
    const isLocalMin =
      lookBack.length >= 3 &&
      isLocalEnergyMinimum(lookBack, frames);
    if (current.length >= needed && (isLocalMin || atEnd)) {
      parts.push(current);
      current = [];
    }
  }
  if (current.length) parts.push(current);
  return parts.length ? parts : [group];
}

/** Kiem tra khung giua doan co nang luong thap hon hai ben. */
function isLocalEnergyMinimum(group: number[], frames: PitchFrame[]): boolean {
  const mid = group[Math.floor(group.length / 2)];
  const left = group[Math.max(0, Math.floor(group.length / 2) - 3)];
  const right = group[Math.min(group.length - 1, Math.floor(group.length / 2) + 3)];
  return frames[mid].rms < frames[left].rms && frames[mid].rms < frames[right].rms;
}

/** Tao doi tuong AudioSyllable tu mot nhom khung. */
function buildSyllable(
  group: number[],
  frames: PitchFrame[],
  index: number,
): AudioSyllable | null {
  const f0s = group.map((i) => frames[i].f0).filter((v): v is number => v !== null);
  if (!f0s.length) return null;

  const sorted = [...f0s].sort((a, b) => a - b);
  const medianF0 = sorted[Math.floor(sorted.length / 2)];
  const energy =
    group.reduce((s, i) => s + frames[i].energy, 0) / group.length;

  return {
    index,
    start: frames[group[0]].time,
    end: frames[group[group.length - 1]].time,
    medianF0,
    duration: frames[group[group.length - 1]].time - frames[group[0]].time,
    energy,
    f0s,
  };
}

/**
 * Chuan hoa so am tiet tach duoc theo so am tiet mong doi.
 * Khi doc nhieu hon (hoac it hon) so voi chuan, dung DTW tren do dai
 * de phan bo lai cac moc thoi gian.
 */
export function normalizeSyllableCount(
  syllables: AudioSyllable[],
  expectedCount: number,
): AudioSyllable[] {
  if (!expectedCount || syllables.length === expectedCount) return syllables;
  if (!syllables.length) return [];

  if (syllables.length < expectedCount) {
    // It am tiet: tach nho nhung am tiet dai nhat
    const out = [...syllables];
    let guard = 0;
    while (out.length < expectedCount && guard < expectedCount * 3) {
      guard++;
      let longestIdx = 0;
      for (let i = 1; i < out.length; i++) {
        if (out[i].duration > out[longestIdx].duration) longestIdx = i;
      }
      if (out[longestIdx].duration < 0.12) break;
      const s = out[longestIdx];
      const mid = (s.start + s.end) / 2;
      out.splice(
        longestIdx,
        1,
        { ...s, end: mid, duration: mid - s.start, f0s: s.f0s.slice(0, Math.ceil(s.f0s.length / 2)) },
        {
          ...s,
          index: s.index + 1,
          start: mid,
          duration: s.end - mid,
          medianF0: s.medianF0,
          f0s: s.f0s.slice(Math.ceil(s.f0s.length / 2)),
        },
      );
      out.forEach((item, i) => (item.index = i));
    }
    return out;
  }

  // Nhieu am tiet: gop cac am tiet ngan nhat vao am tiet ke ben
  const out = [...syllables];
  while (out.length > expectedCount) {
    let shortestIdx = 0;
    for (let i = 1; i < out.length; i++) {
      if (out[i].duration < out[shortestIdx].duration) shortestIdx = i;
    }
    const target =
      shortestIdx === 0
        ? 1
        : shortestIdx === out.length - 1
          ? out.length - 2
          : out[shortestIdx - 1].duration <= out[shortestIdx + 1].duration
            ? shortestIdx - 1
            : shortestIdx + 1;

    const a = out[Math.min(target, shortestIdx)];
    const b = out[Math.max(target, shortestIdx)];
    const merged: AudioSyllable = {
      index: a.index,
      start: Math.min(a.start, b.start),
      end: Math.max(a.end, b.end),
      medianF0: (a.medianF0 + b.medianF0) / 2,
      duration: Math.max(a.end, b.end) - Math.min(a.start, b.start),
      energy: (a.energy + b.energy) / 2,
      f0s: [...a.f0s, ...b.f0s],
    };
    out.splice(Math.min(target, shortestIdx), 2, merged);
    out.forEach((item, i) => (item.index = i));
  }
  return out;
}
