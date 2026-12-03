import { NextResponse } from "next/server";
import { syncLibrary } from "@/lib/libsync";
import { runDaily } from "@/lib/channel";
import { cronOk } from "@/lib/cron";

// Vercel 예약 실행(vercel.json crons)이 매일 부르는 주소 — 오늘의 문제 + 어제 정답
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!cronOk(req)) return NextResponse.json({ ok: false, error: "CRON_SECRET이 없거나 맞지 않아요" }, { status: 401 });
  const result = await runDaily(false);
  const library = await syncLibrary().catch((e) => `자료실 연결 오류: ${String(e).slice(0, 80)}`); // 채널 글 → 자료실 (2026-12-03)
  return NextResponse.json({ ok: true, result, library });
}
