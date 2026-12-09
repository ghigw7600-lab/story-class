import { NextResponse } from "next/server";
import { syncContent } from "@/lib/contentsync";
import { syncLibrary } from "@/lib/libsync";
import { runAfternoon } from "@/lib/autopilot";
import { oncePerDay } from "@/lib/settings";
import { cronOk } from "@/lib/cron";

// 매일 타슈켄트 14시(한국 18시): 월수금 쓰기 · 화 듣기 · 목토 읽기 지문 · 일 재미 + 시험 당일 글
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!cronOk(req)) return NextResponse.json({ ok: false, error: "CRON_SECRET이 없거나 맞지 않아요" }, { status: 401 });
  const content = await syncContent(new URL(req.url).origin); // 저장소의 새 콘텐츠 → 창고 (한 번만)
  const result = await oncePerDay("afternoon", runAfternoon);
  const library = await syncLibrary().catch((e) => `자료실 연결 오류: ${String(e).slice(0, 80)}`); // 채널 글 → 자료실
  return NextResponse.json({ ok: true, content, result, library });
}
