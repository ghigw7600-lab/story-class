import { NextResponse } from "next/server";
import { getMe } from "@/lib/session";
import { uploadAsset } from "@/lib/past";

// 기출 그림·음원 한 개씩 받아 비공개 보관 채널에 올림 (Vercel 한 번에 4.5MB 제한 → 화면에서 하나씩 보냄)
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const me = await getMe();
  if (!me || me.role !== "owner") return NextResponse.json({ ok: false, msg: "대표만 올릴 수 있어요" }, { status: 401 });
  const f = (await req.formData()).get("file");
  if (!(f instanceof File)) return NextResponse.json({ ok: false, msg: "파일이 없어요" });
  const msg = await uploadAsset(f);
  return NextResponse.json({ ok: msg.startsWith("✓"), msg });
}
