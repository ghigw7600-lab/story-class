import { NextResponse } from "next/server";
import { syncLibrary } from "@/lib/libsync";
import { runEvening } from "@/lib/autopilot";
import { cronOk } from "@/lib/cron";

// 매일 타슈켄트 20시: 참여 질문 · 화 자료 소개 · 목 수업 모집 · 첫 토요일 유학 상담 · 시험 당일 글
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!cronOk(req)) return NextResponse.json({ ok: false, error: "CRON_SECRET이 없거나 맞지 않아요" }, { status: 401 });
  const result = await runEvening();
  const library = await syncLibrary().catch((e) => `자료실 연결 오류: ${String(e).slice(0, 80)}`); // 채널 글 → 자료실 (2026-12-03)
  return NextResponse.json({ ok: true, result, library });
}
