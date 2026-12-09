import { NextResponse } from "next/server";
import { managerSecret } from "@/lib/bot";
import { onManagerMessage, onManagerCallback, type MMsg, type MCb } from "@/lib/manager";

// 텔레그램(매니저 봇) → 우리 서버. 대화 흐름은 src/lib/manager.ts
// 영상 '지금 올리기'는 응답 뒤(after)에 최대 4분 동안 인스타 처리를 기다림
export const maxDuration = 300;

type Update = { message?: MMsg; callback_query?: MCb };

export async function POST(req: Request) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== managerSecret()) return NextResponse.json({ ok: false }, { status: 401 });
  const up = (await req.json().catch(() => ({}))) as Update;
  try {
    if (up.message) await onManagerMessage(up.message, new URL(req.url).origin);
    else if (up.callback_query) await onManagerCallback(up.callback_query);
  } catch (e) {
    console.error("[manager]", e); // 텔레그램엔 항상 200
  }
  return NextResponse.json({ ok: true });
}
