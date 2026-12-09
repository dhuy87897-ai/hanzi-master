import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import type { SyncedProgress } from "@/core/sync/types";
import { loadProgress, saveProgress } from "@/server/progress-repo";
import { getSessionUser } from "@/server/sessions";

/** Lay tien do da luu cua tai khoan. */
export async function GET(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  return NextResponse.json({ progress: loadProgress(user.id) });
}

/**
 * Day tien do len tai khoan.
 * Du lieu moi duoc GOP voi du lieu dang luu, khong ghi de truc tiep -
 * nho vay ngay ca khi nguoi hoc hoc tren nhieu thiet bi cung luc
 * thi khong co du lieu nao bi mat.
 */
export async function POST(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });

  let body: { progress?: Partial<SyncedProgress> };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  const progress = saveProgress(user.id, body.progress ?? {});
  return NextResponse.json({ progress });
}
