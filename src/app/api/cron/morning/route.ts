import { NextResponse } from "next/server";
import { syncContent } from "@/lib/contentsync";
import { syncLibrary } from "@/lib/libsync";
import { postNextCard } from "@/lib/cards";
import { runExamCampaign } from "@/lib/exams";
import { stockAlert } from "@/lib/autopilot";
import { cronOk } from "@/lib/cron";
import { OWNER_IDS } from "@/lib/env";
import { tgCall } from "@/lib/tg";

// 매일 아침(타슈켄트 10시): 오늘의 표현 카드 1장 + 화·금요일엔 참여 투표 1개 + 시험 일정 캠페인 글
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!cronOk(req)) return NextResponse.json({ ok: false, error: "CRON_SECRET이 없거나 맞지 않아요" }, { status: 401 });
  const content = await syncContent(new URL(req.url).origin); // 저장소의 새 콘텐츠 → 창고 (한 번만)
  const out = [await postNextCard("expression")];
  const day = new Date(Date.now() + 5 * 3600_000).getUTCDay(); // 타슈켄트(UTC+5) 요일
  if (day === 2 || day === 5) out.push(await postNextCard("poll"));
  const exam = await runExamCampaign(); // 시험 일정 캠페인 (오늘 해당하는 글만)
  // 올릴 게 없었으면 대표에게 알림
  const origin = new URL(req.url).origin;
  const stockMsg = await stockAlert(origin); // 월요일: 창고가 2주 치 밑이면 알림
  const empty = out.filter((s) => s.startsWith("승인된"));
  if (empty.length) {
    await Promise.all(OWNER_IDS.map((id) => tgCall("sendMessage", {
      chat_id: id, text: `🌅 아침 카드: ${empty.join(", ")}. 창고가 비었거나(자동 승인 꺼짐이면) 승인할 초안이 있어요.`,
      reply_markup: { inline_keyboard: [[{ text: "🌅 아침 카드 확인", web_app: { url: `${origin}/app?to=/admin/cards` } }]] },
    })));
  }
  const library = await syncLibrary().catch((e) => `자료실 연결 오류: ${String(e).slice(0, 80)}`); // 채널 글 → 자료실 (2026-12-03)
  return NextResponse.json({ ok: true, content, result: out, exam, stock: stockMsg, library });
}
