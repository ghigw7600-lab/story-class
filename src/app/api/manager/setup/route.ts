import { NextResponse } from "next/server";
import { getMe } from "@/lib/session";
import { mgrCall } from "@/lib/tg";
import { managerSecret } from "@/lib/bot";
import { CHANNEL } from "@/lib/channel";
import { MANAGER_BOT_TOKEN } from "@/lib/env";

// 대표가 한 번 여는 주소: /api/manager/setup — 매니저 봇 연결 + 명령어 + 채널 관리자 확인
export async function GET(req: Request) {
  const me = await getMe();
  if (me?.role !== "owner") return NextResponse.json({ ok: false, error: "대표만 할 수 있어요 — 먼저 로그인" }, { status: 403 });
  const page = (title: string, body: string) => new NextResponse(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:24px;line-height:1.7"><h2>${title}</h2>${body}<p><a href="/admin/auto">← 자동 운영으로</a></p></body>`, { headers: { "content-type": "text/html; charset=utf-8" } });
  if (!MANAGER_BOT_TOKEN) return page("❌ 매니저 봇 토큰이 없어요", "<p>Vercel → Settings → Environment Variables 에 <b>MANAGER_BOT_TOKEN</b> 을 넣고 Redeploy 한 뒤 다시 열어 주세요.</p>");
  const origin = new URL(req.url).origin;
  const hook = await mgrCall("setWebhook", { url: `${origin}/api/manager`, secret_token: managerSecret(), allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
  const cmds = await mgrCall("setMyCommands", { commands: [
    { command: "start", description: "상태 보기" }, { command: "drafts", description: "확인 기다리는 소식" },
    { command: "videos", description: "예약된 영상" }, { command: "ig", description: "인스타 연결 (/ig 토큰)" }, { command: "cancel", description: "고치기·설명글 취소" },
  ] });
  const bot = (await mgrCall("getMe", {})) as { result?: { id: number; username?: string } };
  const mem = bot.result ? ((await mgrCall("getChatMember", { chat_id: CHANNEL, user_id: bot.result.id })) as { result?: { status?: string; can_post_messages?: boolean } }) : {};
  const admin = mem.result?.status === "creator" || (mem.result?.status === "administrator" && mem.result?.can_post_messages);
  return page(hook.ok ? "✅ 매니저 봇 연결 완료" : "❌ 매니저 봇 연결 실패", `
<p>봇: <b>@${bot.result?.username ?? "?"}</b> · webhook: ${hook.ok ? "ok" : String(hook.description ?? "실패")} · 명령어: ${cmds.ok ? "ok" : "실패"}</p>
<p>채널 ${CHANNEL} 관리자: ${admin ? "✅ 됨 (영상 올리기 가능)" : "❌ 아직 — 채널 → 관리자 → 관리자 추가 → 이 봇 → <b>메시지 게시</b> 켜기 (영상을 채널에 올릴 때 필요)"}</p>
<p>이제 텔레그램에서 @${bot.result?.username ?? "매니저 봇"} 에 /start 를 보내 보세요.</p>`);
}
