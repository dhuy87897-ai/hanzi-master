/**
 * Lop giao tiep AI roleplay.
 *
 * Hai che do:
 *  - "scripted": phai hoi thoai co san trong kich ban (mac dinh, khong can API).
 *  - "ai": nhan vien AI tu dong noi dua tren tinh huong, co gan them API
 *    OpenAI-compatible. Neu khong co key, tu dong quay ve che do scripted.
 */

import type { Scenario } from "@/core/types";

/** Mot luot trong hoi thoai AI. */
export interface RoleplayTurn {
  role: "user" | "assistant";
  /** Noi dung tieng Trung. */
  zh: string;
  /** Pinyin (chi AI cung cap). */
  py?: string;
  /** Nghia tieng Viet (chi AI cung cap). */
  vi?: string;
  /** Ghi chu ngan phap/tu vung ngắn. */
  note?: string;
}

/** Phan hoi tu API roleplay. */
export interface RoleplayReply {
  zh: string;
  py?: string;
  vi?: string;
  note?: string;
}

/** Loi khi goi API. */
export class RoleplayError extends Error {
  constructor(
    message: string,
    /** true neu loi do phai do thieu key => duoc phep fallback. */
    public readonly canFallback = true,
  ) {
    super(message);
    this.name = "RoleplayError";
  }
}

/** Kiem tra server co san API roleplay khong (khong lo key). */
export async function isRoleplayAvailable(): Promise<boolean> {
  // Ban build tinh (host tinh) khong co may chu -> khong goi API, tranh 404 trong console.
  if (process.env.NEXT_PUBLIC_STATIC_ONLY === "1") return false;
  try {
    const res = await fetch("/api/roleplay", { method: "GET" });
    if (!res.ok) return false;
    const data = (await res.json()) as { available?: boolean };
    return Boolean(data.available);
  } catch {
    return false;
  }
}

/**
 * Gui mot luot hoi thoai toi API roleplay.
 * @param scenarioId Id kich ban (server tu tra cua)
 * @param turns Cac luot da troi qua (chi gui 12 luot gan nhat)
 * @param userText Noi dung nguoi hoc vua noi
 */
export async function requestAiReply(
  scenarioId: string,
  turns: RoleplayTurn[],
  userText: string,
): Promise<RoleplayReply> {
  const res = await fetch("/api/roleplay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scenarioId,
      userText,
      turns: turns.slice(-12).map((t) => ({ role: t.role, zh: t.zh })),
    }),
  });

  if (res.status === 503) {
    throw new RoleplayError("Chua cau hinh khoa API cho AI roleplay.", true);
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new RoleplayError(detail || "May chu tra ve loi " + res.status, false);
  }

  const data = (await res.json()) as RoleplayReply;
  if (!data.zh) throw new RoleplayError("AI khong tra ve noi dung hop le.", false);
  return data;
}

/** Mau JSON mong doi tu AI. */
const JSON_SHAPE = '{"zh":"...", "py":"...", "vi":"...", "note":"..."}';

/**
 * Dung prompt he thong cho API roleplay.
 * @param scenario Kich ban dang luyen
 */
export function buildSystemPrompt(scenario: Scenario): string {
  return [
    "Ban la giao vien luyen noi tieng Trung cho nguoi Viet o cap HSK " + scenario.level + ".",
    "Ban dong vai: " + scenario.titleZh + " - " + scenario.title + ".",
    "Muc tieu buoi luyen: " + scenario.goal,
    "Tu khoa trong tam: " + scenario.keyWords.join(" / ") + ".",
    "Ngu canh: " + scenario.description,
    "Quy tac:",
    "1. Chi tra loi bang tieng Trung, giong loi thoai trong kich ban (1-2 cau, toi da 30 chu Han).",
    "2. Dung dung cap nguoi hoc, khong dung tu vung qua kho so voi HSK " + scenario.level + ".",
    "3. Neu nguoi hoc sai, van tra loi dung ngu canh roi gop y ngan.",
    "4. Tra loi dung dinh dang JSON, khong them chu ngoai JSON:",
    JSON_SHAPE,
    "Trong do py la pinyin co dau, vi la nghia tieng Viet, note la gop y ngan ve ngu phap hoac tu vung (tieng Viet, toi da 1 cau).",
  ].join("\n");
}
