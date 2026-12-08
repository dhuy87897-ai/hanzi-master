/**
 * Tien ich resample mau am thanh.
 * Muc tieu: dua moi ban ghi ve 16 kHz mono de moi bo phan tich
 * (YIN, VAD, tach am tiet) chay tren cung mot moc thoi gian.
 */

/**
 * Resample bang noi suy tuyen tinh.
 * @param samples Duong mau goc (Float32, -1..1)
 * @param fromRate Tan so mau goc (Hz)
 * @param toRate Tan so mau dich (Hz)
 */
export function resample(
  samples: Float32Array,
  fromRate: number,
  toRate: number,
): Float32Array {
  if (fromRate === toRate) return samples;
  const ratio = fromRate / toRate;
  const outLength = Math.round(samples.length / ratio);
  const out = new Float32Array(outLength);

  for (let i = 0; i < outLength; i++) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const i1 = Math.min(i0 + 1, samples.length - 1);
    const frac = pos - i0;
    out[i] = samples[i0] * (1 - frac) + samples[i1] * frac;
  }
  return out;
}

/** Quy doi mau 16-bit (Int16) sang Float32 trong khoang -1..1. */
export function int16ToFloat32(pcm: Int16Array): Float32Array {
  const out = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) {
    out[i] = pcm[i] / 32768;
  }
  return out;
}

/** Quy doi Float32 sang Int16 (cho API server). */
export function float32ToInt16(samples: Float32Array): Int16Array {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    out[i] = Math.round(s < 0 ? s * 0x8000 : s * 0x7fff);
  }
  return out;
}

/** Tan so mau chuan cho xu ly phat am. */
export const TARGET_SAMPLE_RATE = 16000;
