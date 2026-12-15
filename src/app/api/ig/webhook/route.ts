import { NextResponse, after } from "next/server";
import { validSignature, onComment, type CommentValue } from "@/lib/igdm";

// 인스타(Meta) → 우리 서버. 댓글이 달리면 알림이 옴 → 댓글 단 사람에게 자료 DM (src/lib/igdm.ts)
// Meta 앱 대시보드 Webhooks: 주소 = https://class.storydesk.co.kr/api/ig/webhook · 확인 토큰 = IG_WEBHOOK_VERIFY_TOKEN · 구독 = comments
export const maxDuration = 60;

// 처음 연결할 때 Meta가 "이 주소 맞아?" 하고 한 번 물어봄
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const want = (process.env.IG_WEBHOOK_VERIFY_TOKEN ?? "").trim();
  if (p.get("hub.mode") === "subscribe" && want && p.get("hub.verify_token") === want) {
    return new Response(p.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("forbidden", { status: 403 });
}

type Payload = { object?: string; entry?: { id?: string; changes?: { field?: string; value?: CommentValue }[] }[] };

export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) return NextResponse.json({ ok: false }, { status: 401 });
  let body: Payload;
  try { body = JSON.parse(raw) as Payload; } catch { return NextResponse.json({ ok: true }); }
  const origin = new URL(req.url).origin;
  // Meta는 빨리 200을 받아야 해서, 실제 DM은 응답 뒤에
  after(async () => {
    for (const e of body.entry ?? []) {
      for (const ch of e.changes ?? []) {
        if (ch.field !== "comments" || !ch.value) continue;
        try { console.log("[ig-dm]", await onComment(e.id ?? "", ch.value, origin)); }
        catch (err) { console.error("[ig-dm]", err); }
      }
    }
  });
  return NextResponse.json({ ok: true });
}
