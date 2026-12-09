import { NextResponse } from "next/server";
import { syncContent } from "@/lib/contentsync";
import { syncLibrary } from "@/lib/libsync";
import { runNoon } from "@/lib/autopilot";
import { oncePerDay } from "@/lib/settings";
import { cronOk } from "@/lib/cron";

// 매일 타슈켄트 12시(한국 16시): 승인된 소식 1개, 없으면 정보 글(TOPIK·한국 생활·유학)
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!cronOk(req)) return NextResponse.json({ ok: false, error: "CRON_SECRET이 없거나 맞지 않아요" }, { status: 401 });
  const content = await syncContent(new URL(req.url).origin); // 저장소의 새 콘텐츠 → 창고 (한 번만)
  const result = await oncePerDay("news-post", runNoon);
  const library = await syncLibrary().catch((e) => `자료실 연결 오류: ${String(e).slice(0, 80)}`); // 채널 글 → 자료실
  return NextResponse.json({ ok: true, content, result, library });
}
