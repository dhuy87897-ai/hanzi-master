/**
 * API: AI roleplay — sinh luot noi tiep theo cho nhan vien AI.
 *
 * Proxy sang dich vu OpenAI-compatible. Key chi nam o server.
 * Khong co key -> tra 503 de client tu fallback sang kich ban co san.
 */

import { NextResponse } from "next/server";

import { RATE_LIMITS, limitByIp } from "@/server/rate-limit";

import { getScenario } from "@/core/data";
import { buildSystemPrompt } from "@/core/chat/roleplay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TURNS = 12;

/** Ky tu bao quanh can lo bo khi AI tra ve ban thuong. */
const QUOTE = String.fromCharCode(96);
const DQUOTE = String.fromCharCode(34);

/** Kiem tra API co san khong (khong lo key ra ngoai). */
export async function GET() {
  return NextResponse.json({
    available: Boolean(process.env.OPENAI_API_KEY),
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
  });
}

interface TurnInput {
  role?: string;
  zh?: string;
}

export async function POST(request: Request) {
  const blocked = limitByIp(request, "roleplay", RATE_LIMITS.ai);
  if (blocked) return blocked;

  let body: {
    scenarioId?: string;
    userText?: string;
    turns?: TurnInput[];
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Du lieu gui len khong hop le." }, { status: 400 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Chua cau hinh OPENAI_API_KEY. App se dung kich ban co san." },
      { status: 503 },
    );
  }

  const scenario = body.scenarioId ? getScenario(body.scenarioId) : undefined;
  if (!scenario) {
    return NextResponse.json({ error: "Khong tim thay kich ban." }, { status: 404 });
  }

  const userText = (body.userText ?? "").trim().slice(0, 300);
  const turns = (body.turns ?? [])
    .filter((t) => (t.role === "user" || t.role === "assistant") && t.zh)
    .slice(-MAX_TURNS);

  const messages = [
    { role: "system", content: buildSystemPrompt(scenario) },
    ...turns.map((t) => ({
      role: t.role === "user" ? "user" : "assistant",
      content: t.zh ?? "",
    })),
    { role: "user", content: userText || "Bat dau cuoc hoi thoai di." },
  ];

  const base = process.env.WHISPER_API_BASE ?? "https://api.openai.com/v1";
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        max_tokens: 220,
        response_format: { type: "json_object" },
        messages,
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      return NextResponse.json(
        { error: `Dich vu AI tra ve loi ${res.status}: ${detail.slice(0, 200)}` },
        { status: 502 },
      );
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content ?? "";

    let parsed: { zh?: string; py?: string; vi?: string; note?: string } = {};
    try {
      parsed = JSON.parse(raw) as typeof parsed;
    } catch {
      // Model tra ve ban thuong -> dung chinh no lam noi dung tieng Trung
      const cleaned = raw
        .split("\n")[0]
        .split(QUOTE)
        .join("")
        .split(DQUOTE)
        .join("")
        .trim()
        .slice(0, 120);
      parsed = { zh: cleaned };
    }

    if (!parsed.zh) {
      return NextResponse.json({ error: "AI khong tra ve noi dung hop le." }, { status: 502 });
    }

    return NextResponse.json({
      zh: parsed.zh,
      py: parsed.py ?? "",
      vi: parsed.vi ?? "",
      note: parsed.note ?? "",
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Loi mang khi goi dich vu AI." },
      { status: 502 },
    );
  }
}
