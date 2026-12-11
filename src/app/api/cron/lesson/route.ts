import { NextResponse } from "next/server";
import { cronOk } from "@/lib/cron";
import { postDaily } from "@/lib/daily";
import { mgrNotify } from "@/lib/manager";

// 매일 19:00 KST (10:00 UTC): 원장 검수가 끝난 오늘 수업을 수강생 1:1방 + 반 비공개 그룹에 올림 (2026-12-10)
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!cronOk(req)) return NextResponse.json({ ok: false, error: "CRON_SECRET이 없거나 맞지 않아요" }, { status: 401 });
  const result = await postDaily(new URL(req.url).origin);
  // 검수 전이라 못 올렸으면 대표에게 알림
  if (result.some((r) => r.includes("검수"))) await mgrNotify(`📘 ${result.join("\n")}\n관리 화면 수업 › 매일 수업에서 승인하면 바로 올릴 수 있어요.`);
  return NextResponse.json({ ok: true, result });
}
