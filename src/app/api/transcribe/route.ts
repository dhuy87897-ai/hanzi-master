/**
 * API: chuyen giong noi thanh van ban (Whisper).
 *
 * Day la route "fallback" khi trinh duyet khong ho tro Web Speech API
 * (iOS Safari, Firefox) hoac khi can do chinh xac cao hon.
 * API key chi nam o phia server, khong bao gio lo ra trinh duyet.
 */

import { NextResponse } from "next/server";

import { RATE_LIMITS, limitByIp } from "@/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Kich thuoc toi da cho file audio (10 MB). */
const MAX_FILE_SIZE = 10 * 1024 * 1024;

/**
 * Kiem tra may chu co the chuyen doi giong noi hay khong (khong lo key ra ngoai).
 * Client dung endpoint nay de tranh gui file khi chua co key.
 */
export async function GET() {
  return NextResponse.json({
    available: Boolean(process.env.OPENAI_API_KEY),
    provider: process.env.WHISPER_API_BASE ? "whisper" : "webspeech",
  });
}

export async function POST(request: Request) {
  const blocked = limitByIp(request, "transcribe", RATE_LIMITS.ai);
  if (blocked) return blocked;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Du lieu gui len khong hop le (can multipart/form-data)." },
      { status: 400 },
    );
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Khong tim thay file audio." },
      { status: 400 },
    );
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "File audio qua lon (toi da 10 MB)." },
      { status: 413 },
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Chua cau hinh OPENAI_API_KEY. Hay dung Web Speech API tren trinh duyet, hoac them key vao .env.local.",
      },
      { status: 503 },
    );
  }

  const base = process.env.WHISPER_API_BASE ?? "https://api.openai.com/v1";

  const upstream = new FormData();
  upstream.append(
    "file",
    new Blob([await file.arrayBuffer()], { type: file.type || "audio/webm" }),
    "recording.webm",
  );
  upstream.append("model", "whisper-1");
  upstream.append("language", "zh");
  upstream.append("response_format", "json");

  try {
    const res = await fetch(`${base}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: upstream,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      return NextResponse.json(
        { error: `Dich vu chuyen doi that bai (${res.status}): ${detail.slice(0, 300)}` },
        { status: 502 },
      );
    }

    const data = (await res.json()) as { text?: string };
    return NextResponse.json({ text: data.text ?? "" });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Loi mang khi goi dich vu chuyen doi." },
      { status: 502 },
    );
  }
}
