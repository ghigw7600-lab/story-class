import { NextResponse } from "next/server";
import { postNextApproved } from "@/lib/news";
import { oncePerDay } from "@/lib/settings";
import { cronOk } from "@/lib/cron";

// 매일 한국 21시(타슈켄트 17시): 두 번째 소식 1개 (2026-12-15 대표 — 하루 2개). 승인된 게 없으면 쉼.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!cronOk(req)) return NextResponse.json({ ok: false, error: "CRON_SECRET이 없거나 맞지 않아요" }, { status: 401 });
  const result = await oncePerDay("news-post2", async () => [await postNextApproved()]);
  return NextResponse.json({ ok: true, result });
}
