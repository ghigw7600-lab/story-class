import "server-only";
import { getSetting, setSetting } from "./settings";

// 인스타그램 자동 업로드 (2026-12-09) — @story.topik (크리에이터 계정)
// 방식 = "Instagram API with Instagram Login": 페이스북 페이지 없이 graph.instagram.com 으로.
// 토큰 = Meta 앱 대시보드 [Generate token] 에서 받은 60일 토큰 → 대표가 매니저 봇에 "/ig 토큰" → settings ig_token.
// 7일마다 자동 연장(refresh). 릴스 올리기 = ① 컨테이너(video_url) ② 처리 끝(FINISHED) 확인 ③ media_publish.

const VER = () => (process.env.IG_API_VERSION ?? "").trim() || "v26.0";
const url = (p: string) => `https://graph.instagram.com/${VER()}/${p}`;
type IgErr = { error?: { message?: string; code?: number; error_user_msg?: string } };
const errMsg = (r: IgErr) => r.error?.error_user_msg || r.error?.message || "알 수 없는 오류";

export const igToken = () => getSetting("ig_token", "");

async function ig<T>(method: "GET" | "POST", path: string, params: Record<string, string> = {}, token?: string): Promise<T & IgErr> {
  const t = token ?? (await igToken());
  if (!t) return { error: { message: "인스타 연결 전이에요 — 매니저 봇에 /ig 토큰 을 보내 주세요" } } as T & IgErr;
  const qs = new URLSearchParams({ ...params, access_token: t });
  try {
    const r = await fetch(method === "GET" ? `${url(path)}?${qs}` : url(path), {
      method, ...(method === "POST" ? { body: qs } : {}), signal: AbortSignal.timeout(30000),
    });
    return (await r.json().catch(() => ({ error: { message: `HTTP ${r.status}` } }))) as T & IgErr;
  } catch (e) { return { error: { message: String(e).slice(0, 120) } } as T & IgErr; }
}

// 대표가 보낸 토큰 확인 → 저장
export async function connectIg(token: string): Promise<{ ok: boolean; text: string }> {
  const me = await ig<{ user_id?: string; username?: string; account_type?: string }>("GET", "me", { fields: "user_id,username,account_type" }, token);
  if (!me.username) return { ok: false, text: `❌ 연결 실패: ${errMsg(me)}\n앱 대시보드 → Instagram → API setup with Instagram business login → [Generate token] 에서 받은 토큰인지 확인해 주세요.` };
  await setSetting("ig_token", token);
  await setSetting("ig_user", me.username);
  await setSetting("ig_token_at", new Date().toISOString());
  return { ok: true, text: `✅ 인스타 @${me.username} 연결됐어요 (${me.account_type ?? "프로페셔널"} 계정).\n토큰은 60일짜리인데 7일마다 자동으로 연장해요.` };
}

export async function igStatus(): Promise<string> {
  const [t, user, at] = await Promise.all([igToken(), getSetting("ig_user"), getSetting("ig_token_at")]);
  if (!t) return "연결 전 — /ig 토큰";
  return `@${user || "?"} 연결됨${at ? ` (토큰 연장 ${at.slice(5, 10).replace("-", "/")})` : ""}`;
}

// 하루 한 번, 토큰이 7일 넘었으면 60일로 다시 연장
export async function refreshIg(): Promise<string | null> {
  const [t, at] = await Promise.all([igToken(), getSetting("ig_token_at")]);
  if (!t || (at && Date.now() - Date.parse(at) < 7 * 86400_000)) return null;
  try {
    const r = (await (await fetch(`https://graph.instagram.com/refresh_access_token?${new URLSearchParams({ grant_type: "ig_refresh_token", access_token: t })}`, { signal: AbortSignal.timeout(20000) })).json()) as { access_token?: string } & IgErr;
    if (!r.access_token) return `인스타 토큰 연장 실패: ${errMsg(r)}`;
    await setSetting("ig_token", r.access_token);
    await setSetting("ig_token_at", new Date().toISOString());
    return "인스타 토큰 연장";
  } catch (e) { return `인스타 토큰 연장 오류: ${String(e).slice(0, 80)}`; }
}

export async function createReel(videoUrl: string, caption: string) {
  return ig<{ id?: string }>("POST", "me/media", { media_type: "REELS", video_url: videoUrl, caption, share_to_feed: "true" });
}
export async function containerStatus(id: string): Promise<{ code: string; detail: string }> {
  const r = await ig<{ status_code?: string; status?: string }>("GET", id, { fields: "status_code,status" });
  return { code: r.status_code ?? (r.error ? "ERROR" : ""), detail: r.status ?? (r.error ? errMsg(r) : "") };
}
export async function publishReel(containerId: string): Promise<{ id?: string; permalink?: string; error?: string }> {
  const p = await ig<{ id?: string }>("POST", "me/media_publish", { creation_id: containerId });
  if (!p.id) return { error: errMsg(p) };
  const m = await ig<{ permalink?: string }>("GET", p.id, { fields: "permalink" });
  return { id: p.id, permalink: m.permalink };
}
