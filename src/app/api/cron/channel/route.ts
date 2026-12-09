import { NextResponse } from "next/server";
import { syncContent } from "@/lib/contentsync";
import { syncLibrary } from "@/lib/libsync";
import { runDaily } from "@/lib/channel";
import { oncePerDay } from "@/lib/settings";
import { cronOk } from "@/lib/cron";

// 매일 타슈켄트 18시(한국 22시): 3급 목표 퀴즈 + 오답 해설 (일요일 = 주간 정답 모음)
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!cronOk(req)) return NextResponse.json({ ok: false, error: "CRON_SECRET이 없거나 맞지 않아요" }, { status: 401 });
  const content = await syncContent(new URL(req.url).origin); // 저장소의 새 콘텐츠 → 창고 (한 번만)
  const result = await oncePerDay("channel", () => runDaily(false));
  const library = await syncLibrary().catch((e) => `자료실 연결 오류: ${String(e).slice(0, 80)}`); // 채널 글 → 자료실
  return NextResponse.json({ ok: true, content, result, library });
}
