/**
 * API: phat am thanh (TTS) phia may chu.
 *
 * Muc dich: nhieu thiet bi khong co giong tieng Trung (zh-CN) thi nut
 * "Nghe" tren trinh duyet khong phat ra tieng. Route nay sinh file audio tu
 * dich vu OpenAI-compatible hoac Azure Speech de dam bao chat luon co giong.
 *
 * - Khong co key -> tra 503, client tu fallback sang Web Speech API.
 * - Key chi nam o server, khong bao gio lo ra trinh duyet.
 */

import { NextResponse } from "next/server";

import { RATE_LIMITS, limitByIp } from "@/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Do dai toi da cua cau can phat (ky tu). */
const MAX_TEXT_LENGTH = 500;
/** Toc do phat cho phep. */
const MIN_SPEED = 0.5;
const MAX_SPEED = 1.5;

/** Dinh dang audio ho tro. */
type AudioFormat = "mp3" | "wav";

/** Ten giong mac dinh cua OpenAI. */
const DEFAULT_VOICE = "alloy";

/**
 * Giong mac dinh cua Azure. Ten giong OpenAI ("alloy"...) khong ton tai tren
 * Azure -> Azure tra loi loi, nen phai dung ten giong rieng cua Azure.
 */
const DEFAULT_AZURE_VOICE = "zh-CN-XiaoxiaoNeural";

/** Ten giong Azure hop le, vi du "zh-CN-XiaoxiaoNeural", "zh-CN-shaanxi-XiaoniNeural". */
const AZURE_VOICE_PATTERN = /^[a-z]{2,3}-[A-Z]{2}(-[A-Za-z]+)?-[A-Za-z]+Neural$/;

/**
 * Chon giong cho Azure: dung giong client gui neu dung dinh dang ten giong Azure,
 * neu khong thi dung AZURE_SPEECH_VOICE hoac giong mac dinh.
 * Kiem tra bang regex cung chan viec chen the SSML qua tham so `voice`.
 */
function pickAzureVoice(requested: string | undefined): string {
  if (requested && AZURE_VOICE_PATTERN.test(requested)) return requested;
  const fromEnv = process.env.AZURE_SPEECH_VOICE;
  if (fromEnv && AZURE_VOICE_PATTERN.test(fromEnv)) return fromEnv;
  return DEFAULT_AZURE_VOICE;
}

/**
 * Kiem tra may chu co phat am khong (khong lo key ra ngoai).
 */
export async function GET() {
  const provider = process.env.AZURE_SPEECH_KEY
    ? "azure"
    : process.env.OPENAI_API_KEY
      ? "openai"
      : "none";
  return NextResponse.json({
    available: provider !== "none",
    provider,
    model: process.env.OPENAI_TTS_MODEL ?? "gpt-4o-mini-tts",
  });
}

interface TtsBody {
  text?: string;
  voice?: string;
  speed?: number;
  format?: string;
}
export async function POST(request: Request) {
  const blocked = limitByIp(request, "tts", RATE_LIMITS.tts);
  if (blocked) return blocked;

  let body: TtsBody;
  try {
    body = (await request.json()) as TtsBody;
  } catch {
    return NextResponse.json(
      { error: "Du lieu gui len khong hop le." },
      { status: 400 },
    );
  }

  const text = (body.text ?? "").trim();
  if (!text) {
    return NextResponse.json(
      { error: "Noi dung can phat rong." },
      { status: 400 },
    );
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `Noi dung qua dai (toi da ${MAX_TEXT_LENGTH} ky tu).` },
      { status: 413 },
    );
  }

  const format: AudioFormat = body.format === "wav" ? "wav" : "mp3";
  const rawSpeed = Number(body.speed ?? 1);
  const speed = Math.max(
    MIN_SPEED,
    Math.min(MAX_SPEED, Number.isFinite(rawSpeed) ? rawSpeed : 1),
  );
  const voice = (body.voice ?? DEFAULT_VOICE).slice(0, 40);

  // Azure Speech duoc uu tien neu co key
  if (process.env.AZURE_SPEECH_KEY) {
    const region = process.env.AZURE_SPEECH_REGION ?? "eastasia";
    const outputFormat =
      format === "wav"
        ? "riff-24khz-16bit-mono-pcm"
        : "audio-24khz-48kbitrate-mono-mp3";
    const azureVoice = pickAzureVoice(body.voice);
    const ssml = [
      SPOKEN_OPEN,
      `  <voice name="${azureVoice}"><prosody rate="${Math.round(speed * 100)}%">${escapeXml(text)}</prosody></voice>`,
      "</speak>",
    ].join("");

    try {
      const res = await fetch(
        `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
        {
          method: "POST",
          headers: {
            "Ocp-Apim-Subscription-Key": process.env.AZURE_SPEECH_KEY,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": outputFormat,
            "User-Agent": "hanzi-master",
          },
          body: ssml,
        },
      );
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        return NextResponse.json(
          { error: `Dich vu Azure tra ve loi ${res.status}: ${detail.slice(0, 200)}` },
          { status: 502 },
        );
      }
      const audio = await res.arrayBuffer();
      return new NextResponse(audio, {
        status: 200,
        headers: {
          "Content-Type": format === "wav" ? "audio/wav" : "audio/mpeg",
          "Cache-Control": "public, max-age=86400",
        },
      });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "Loi mang khi goi dich vu phat am." },
        { status: 502 },
      );
    }
  }
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      {
        error:
          "Chua cau hinh khoa API de phat am. App se dung giong san cua trinh duyet.",
      },
      { status: 503 },
    );
  }

  const base = process.env.WHISPER_API_BASE ?? "https://api.openai.com/v1";
  const model = process.env.OPENAI_TTS_MODEL ?? "gpt-4o-mini-tts";

  try {
    const res = await fetch(`${base}/audio/speech`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        voice,
        input: text,
        speed,
        response_format: format,
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      return NextResponse.json(
        { error: `Dich vu phat am tra ve loi ${res.status}: ${detail.slice(0, 200)}` },
        { status: 502 },
      );
    }

    const audio = await res.arrayBuffer();
    if (!audio.byteLength) {
      return NextResponse.json(
        { error: "Dich vu phat am tra ve file rong." },
        { status: 502 },
      );
    }

    return new NextResponse(audio, {
      status: 200,
      headers: {
        "Content-Type": format === "wav" ? "audio/wav" : "audio/mpeg",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Loi mang khi goi dich vu phat am." },
      { status: 502 },
    );
  }
}

/** Mo dau SSML (dung dau nhay XML de khong can escape). */
const SPOKEN_OPEN =
  "<speak version=\"1.0\" xmlns=\"http://www.w3.org/2001/10/synthesis\" xml:lang=\"zh-CN\">";

/** Escape XML cho SSML. */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
