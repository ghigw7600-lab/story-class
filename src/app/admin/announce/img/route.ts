import { getMe } from "@/lib/session";
import { renderAnnounce, DRAFT } from "@/lib/announce";

// 공지 그림 미리보기 (대표만) — ?badge=&title=&sub=
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const me = await getMe();
  if (!me || me.role !== "owner") return new Response("대표만 볼 수 있어요", { status: 401 });
  const q = new URL(req.url).searchParams;
  try {
    const png = await renderAnnounce({ badge: q.get("badge") ?? DRAFT.badge, title: q.get("title") ?? DRAFT.title, sub: q.get("sub") ?? DRAFT.sub });
    return new Response(png, { headers: { "content-type": "image/png", "cache-control": "no-store" } });
  } catch (e) {
    return new Response(`그림 실패: ${String(e)}`, { status: 500 });
  }
}
