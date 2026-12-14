/**
 * API: cham phat am chuyen sau bang Azure Pronunciation Assessment.
 *
 * Dung khi can diem chuan hoa theo chuan cong nghiep (tieng Trung zh-CN).
 * Nhan file WAV PCM 16-bit mono kem reference text de cham.
 */

import { NextResponse } from "next/server";

import { RATE_LIMITS, limitByIp } from "@/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const blocked = limitByIp(request, "pronounce", RATE_LIMITS.ai);
  if (blocked) return blocked;

  const apiKey = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;

  if (!apiKey || !region) {
    return NextResponse.json(
      {
        error:
          "Chua cau hinh AZURE_SPEECH_KEY / AZURE_SPEECH_REGION. Module cham phat am local van hoat dong binh thuong.",
      },
      { status: 503 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Du lieu gui len khong hop le." },
      { status: 400 },
    );
  }

  const file = form.get("file");
  const reference = String(form.get("reference") ?? "").trim();

  if (!(file instanceof File) || !reference) {
    return NextResponse.json(
      { error: "Can file audio (wav) va reference text." },
      { status: 400 },
    );
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "File audio qua lon (toi da 10 MB)." },
      { status: 413 },
    );
  }

  const assessment = {
    ReferenceText: reference,
    GradingSystem: "HundredMark",
    Granularity: "Phoneme",
    Dimension: "Comprehensive",
    EnableMiscue: false,
  };

  const endpoint = `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=zh-CN&format=detailed`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": apiKey,
        "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000",
        "Pronunciation-Assessment": Buffer.from(JSON.stringify(assessment)).toString("base64"),
      },
      body: await file.arrayBuffer(),
    });

    const data = (await res.json()) as Record<string, unknown>;

    if (!res.ok) {
      return NextResponse.json(
        { error: `Dich vu cham phat am tra ve loi ${res.status}.`, detail: data },
        { status: 502 },
      );
    }

    const nBest = (data.NBestPhonemes as unknown[]) ?? [];
    const first = (nBest[0] ?? {}) as { PronScore?: number; AccuracyScore?: number; FluencyScore?: number; CompletenessScore?: number };

    return NextResponse.json({
      overallScore: first.PronScore ?? 0,
      accuracyScore: first.AccuracyScore ?? 0,
      fluencyScore: first.FluencyScore ?? 0,
      completenessScore: first.CompletenessScore ?? 0,
      raw: data,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Loi khi goi dich vu cham phat am." },
      { status: 502 },
    );
  }
}
