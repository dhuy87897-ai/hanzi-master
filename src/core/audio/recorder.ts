/**
 * Thu giong noi bang trinh duyet.
 *
 * - MediaRecorder tao file audio (de phat lai hoac gui len server).
 * - AudioWorklet (fallback: ScriptProcessor) trich mau Float32 de phan tich
 *   cao do theo thoi gian thuc.
 */

import type { RecordingResult } from "@/core/types";
import { float32ToInt16, TARGET_SAMPLE_RATE } from "./resample";

/** Du lieu thu duoc trong luc ghi. */
export interface RecorderSnapshot {
  /** Thoi gian da ghi (giay). */
  duration: number;
  /** Muc do am (0..1). */
  level: number;
}

/** Lop bao quanh toan bo thao tac ghi am. */
export class VoiceRecorder {
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private samples: Float32Array[] = [];
  private source: MediaStreamAudioSourceNode | null = null;
  private node: AudioNode | null = null;
  private workletReady = false;
  private startedAt = 0;
  private levelListeners: ((level: number) => void)[] = [];

  /** So mau Float32 da thu duoc. */
  get sampleCount(): number {
    return this.samples.reduce((s, c) => s + c.length, 0);
  }

  /** Tan so mau cua AudioContext hien tai. */
  get sampleRate(): number {
    return this.context?.sampleRate ?? 48000;
  }

  /** Bat dau ghi am. */
  async start(): Promise<void> {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("Trinh duyet khong ho tro ghi am (getUserMedia).");
    }

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        // Tat AGC de bien do phan tinh on dinh
        autoGainControl: false,
      },
    });

    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    this.context = new AudioCtor();
    if (this.context.state === "suspended") await this.context.resume();

    this.source = this.context.createMediaStreamSource(this.stream);

    // 1. AudioWorklet (u vien, ho tro Chrome/Edge/Safari 14.1+)
    const workletLoaded = await this.tryLoadWorklet();
    if (workletLoaded) {
      const workletNode = new AudioWorkletNode(this.context, "pcm-capture");
      workletNode.port.onmessage = (event: MessageEvent) => {
        const data = event.data as Float32Array;
        this.samples.push(data);
        this.notifyLevel(data);
      };
      this.source.connect(workletNode);
      // No sang destination de AudioWorklet duoc keo hoat dong
      const silent = this.context.createGain();
      silent.gain.value = 0;
      workletNode.connect(silent).connect(this.context.destination);
      this.node = workletNode;
    } else {
      // 2. ScriptProcessorNode (fallback phong tho)
      const processor = this.context.createScriptProcessor(4096, 1, 1);
      processor.onaudioprocess = (event) => {
        const input = event.inputBuffer.getChannelData(0);
        const copy = new Float32Array(input);
        this.samples.push(copy);
        this.notifyLevel(copy);
      };
      this.source.connect(processor);
      const silent = this.context.createGain();
      silent.gain.value = 0;
      processor.connect(silent).connect(this.context.destination);
      this.node = processor;
    }

    // 3. MediaRecorder de co file audio
    try {
      const mimeType = pickMimeType();
      this.mediaRecorder = mimeType
        ? new MediaRecorder(this.stream, { mimeType })
        : new MediaRecorder(this.stream);
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.chunks.push(e.data);
      };
      this.mediaRecorder.start(100);
    } catch {
      this.mediaRecorder = null;
    }

    this.startedAt = performance.now();
  }

  /** Dung ghi va tra ve ket qua. */
  async stop(): Promise<RecordingResult> {
    const duration = (performance.now() - this.startedAt) / 1000;

    let blob = new Blob(this.chunks, { type: this.chunks.length ? "audio/webm" : "audio/wav" });
    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      const finished = new Promise<void>((resolve) => {
        this.mediaRecorder!.onstop = () => resolve();
      });
      this.mediaRecorder.stop();
      await finished;
      blob = new Blob(this.chunks, { type: this.mediaRecorder.mimeType || "audio/webm" });
    }

    const merged = this.mergeSamples();
    this.cleanup();

    return {
      blob,
      url: URL.createObjectURL(blob),
      duration,
      pcm: float32ToInt16(merged),
      sampleRate: this.sampleRate,
    };
  }

  /** Huy ghi va giai phong tai nguyen. */
  cancel(): void {
    try {
      if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
        this.mediaRecorder.stop();
      }
    } catch {
      /* bo qua */
    }
    this.cleanup();
  }

  /** Giai phong tai nguyen. */
  private cleanup(): void {
    this.node?.disconnect();
    this.source?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.context?.close();
    this.node = null;
    this.source = null;
    this.stream = null;
    this.context = null;
    this.mediaRecorder = null;
  }

  /**
   * Dang ky ham theo doi muc do am (0..1) de ve dong ho vai dong.
   * @returns Ham huy dang ky.
   */
  onLevel(listener: (level: number) => void): () => void {
    this.levelListeners.push(listener);
    return () => {
      this.levelListeners = this.levelListeners.filter((l) => l !== listener);
    };
  }

  /** Tinh RMS va bao cho cac listener. */
  private notifyLevel(chunk: Float32Array): void {
    if (!this.levelListeners.length) return;
    let sum = 0;
    for (let i = 0; i < chunk.length; i++) sum += chunk[i] * chunk[i];
    const rms = Math.sqrt(sum / Math.max(1, chunk.length));
    const level = Math.min(1, rms * 6);
    for (const listener of this.levelListeners) listener(level);
  }

  /** Noi cac chunk mau thanh mot mang lien. */
  private mergeSamples(): Float32Array {
    const total = this.samples.reduce((s, c) => s + c.length, 0);
    const out = new Float32Array(total);
    let offset = 0;
    for (const chunk of this.samples) {
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  }

  /** Thu tai AudioWorklet qua Blob URL (khong can file build rieng). */
  private async tryLoadWorklet(): Promise<boolean> {
    if (!this.context || this.workletReady) return this.workletReady;
    if (!("audioWorklet" in this.context)) return false;
    try {
      const code = [
        "class PCMCapture extends AudioWorkletProcessor {",
        "  process(inputs) {",
        "    const input = inputs[0];",
        "    if (input && input[0]) {",
        "      this.port.postMessage(new Float32Array(input[0]));",
        "    }",
        "    return true;",
        "  }",
        "}",
        "registerProcessor('pcm-capture', PCMCapture);",
      ].join("\n");
      const url = URL.createObjectURL(new Blob([code], { type: "application/javascript" }));
      await this.context.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
      this.workletReady = true;
      return true;
    } catch {
      return false;
    }
  }
}

/** Chon mime type tot nhat cho MediaRecorder tren trinh duyet hien tai. */
function pickMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported?.(type)) return type;
  }
  return null;
}

/**
 * Resample mau ghi am ve tan so chuan 16 kHz de phan tich.
 */
export function prepareSamplesForAnalysis(
  samples: Float32Array,
  sampleRate: number,
): Float32Array {
  if (sampleRate === TARGET_SAMPLE_RATE) return samples;
  const ratio = sampleRate / TARGET_SAMPLE_RATE;
  const outLength = Math.max(1, Math.round(samples.length / ratio));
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
