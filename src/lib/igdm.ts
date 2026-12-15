import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { db, logEvent } from "./db";
import { getSetting, setSetting } from "./settings";
import { igToken } from "./instagram";
import { BOT_USERNAME } from "./env";
import { CAMPAIGNS, getState, type Campaign } from "./reelcamp";
import { mgrNotify } from "./manager";

// 인스타 "댓글 남기면 DM으로 자료" (2026-12-15, 대표 "스토리토픽 계정에 적용")
// 흐름: @story.topik 게시물에 댓글 → Meta가 /api/ig/webhook 으로 알림 → 댓글 단 사람에게 '비공개 답장'(DM) 1통
//        = 지금 캠페인 PDF 링크 + 수업 봇(@storykorean_bot ?start=ig) → 댓글에도 공개 답글 "DM 보냈어요".
// 규칙: 같은 댓글 1번 · 같은 사람에게 같은 자료 1번 · 우리 계정이 단 댓글·답글(대댓글)은 건너뜀.
// 인스타 규칙상 비공개 답장은 댓글 1개당 1통, 댓글 단 뒤 7일 안에만 가능.
// 켜고 끄기 = 매니저 봇 /dm on · /dm off (settings ig_dm, 기본 켜짐). 기록 = 표 ig_comment_dm (0015).

const VER = () => (process.env.IG_API_VERSION ?? "").trim() || "v26.0";
const api = (p: string) => `https://graph.instagram.com/${VER()}/${p}`;

export const dmOn = async () => (await getSetting("ig_dm", "on")) === "on";

// Meta가 보낸 알림이 진짜인지 (앱 시크릿으로 서명 확인)
export function validSignature(raw: string, header: string | null): boolean {
  const secret = (process.env.IG_APP_SECRET ?? "").trim();
  if (!secret || !header?.startsWith("sha256=")) return false;
  const want = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const got = Buffer.from(header.slice(7));
  return want.length === got.length && timingSafeEqual(want, got);
}

// 지금 보낼 자료 = 가장 최근에 시작한 릴스 캠페인 (없으면 마지막으로 만든 캠페인)
export async function currentCampaign(): Promise<Campaign> {
  let best: Campaign = CAMPAIGNS[CAMPAIGNS.length - 1];
  let bestAt = "";
  for (const c of CAMPAIGNS) {
    const s = await getState(c.id);
    if (s && s.status !== "cancelled" && s.started_at > bestAt) { best = c; bestAt = s.started_at; }
  }
  return best;
}

// ── 우즈벡어 문구 (현지인 확인 필요) ──
function dmText(c: Campaign, origin: string) {
  const title = c.pdf.library_title.replace(/\s*\(PDF\)\s*$/, "");
  const bot = BOT_USERNAME || "storykorean_bot";
  return [
    "Salom! 👋 Izoh qoldirganingiz uchun rahmat.",
    "",
    `${title} — PDF darslik:`,
    `${origin}${c.pdf.path}`,
    "",
    "Shunday materiallar va har kuni yangi mashqlar Telegram botimizda 👇",
    `https://t.me/${bot}?start=ig`,
  ].join("\n");
}
const PUBLIC_REPLIES = [
  "Direct'ga PDF yubordik 📩",
  "Yubordik! Direct'ni tekshiring 📗",
  "PDF Direct'da sizni kutyapti 📩",
];

type IgRes = { error?: { message?: string; code?: number; error_subcode?: number } };
async function igPost(path: string, body: Record<string, unknown>, token: string): Promise<IgRes & { id?: string; message_id?: string }> {
  try {
    const r = await fetch(api(path), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
    return (await r.json().catch(() => ({ error: { message: `HTTP ${r.status}` } }))) as IgRes;
  } catch (e) { return { error: { message: String(e).slice(0, 120) } }; }
}

export type CommentValue = {
  id?: string; text?: string; parent_id?: string;
  from?: { id?: string; username?: string };
  media?: { id?: string; media_product_type?: string };
};

// 댓글 알림 하나 처리
export async function onComment(accountId: string, v: CommentValue, origin: string): Promise<string> {
  const commentId = v.id;
  const from = v.from ?? {};
  if (!commentId || !from.id) return "댓글 정보 없음";
  if (from.id === accountId || (from.username && from.username === (await getSetting("ig_user")))) return "우리 계정 댓글";
  if (v.parent_id) return "대댓글";
  if (!(await dmOn())) return "꺼 둠";

  const c = await currentCampaign();
  // 같은 댓글이 이미 있으면 끝 (Meta는 같은 알림을 다시 보낼 때가 있음)
  const ins = await db().from("ig_comment_dm").insert({
    comment_id: commentId, ig_user_id: from.id, username: from.username ?? null,
    media_id: v.media?.id ?? null, comment_text: (v.text ?? "").slice(0, 500), campaign: c.id,
  });
  if (ins.error) return ins.error.code === "23505" ? "이미 처리한 댓글" : `기록 실패: ${ins.error.message}`;

  const mark = (status: string, note?: string) => db().from("ig_comment_dm").update({ status, note: note ?? null }).eq("comment_id", commentId);

  // 같은 사람에게 같은 자료는 한 번만
  const { count } = await db().from("ig_comment_dm").select("comment_id", { count: "exact", head: true })
    .eq("ig_user_id", from.id).eq("campaign", c.id).eq("status", "sent");
  if (count) { await mark("skipped", "이미 같은 자료 받음"); return "이미 받은 사람"; }

  const token = await igToken();
  if (!token) { await mark("failed", "인스타 토큰 없음"); return "토큰 없음"; }

  const dm = await igPost("me/messages", { recipient: { comment_id: commentId }, message: { text: dmText(c, origin) } }, token);
  if (dm.error) {
    const msg = dm.error.message ?? "알 수 없는 오류";
    await mark("failed", msg.slice(0, 300));
    await alertOnce(`📸 인스타 댓글 DM 실패 (@${from.username ?? "?"})\n${msg}\n\n권한(instagram_business_manage_messages)·토큰을 확인해 주세요. 매니저 봇 /dm 으로 상태를 볼 수 있어요.`);
    return `DM 실패: ${msg}`;
  }
  await mark("sent");
  await logEvent(null, "instagram", "comment_dm", `@${from.username ?? from.id} · ${c.id}`);

  // 댓글에 공개 답글 (실패해도 DM은 이미 감)
  const reply = PUBLIC_REPLIES[Math.floor(Math.random() * PUBLIC_REPLIES.length)];
  const pr = await igPost(`${commentId}/replies`, { message: from.username ? `@${from.username} ${reply}` : reply }, token);
  return pr.error ? `DM 보냄 (공개 답글 실패: ${pr.error.message})` : "DM 보냄";
}

// 같은 오류 알림이 하루에 여러 번 가지 않게
async function alertOnce(text: string) {
  const today = new Date().toISOString().slice(0, 10);
  if ((await getSetting("ig_dm_alert")) === today) return;
  await setSetting("ig_dm_alert", today);
  await mgrNotify(text);
}

// 매니저 봇 /dm 화면
export async function dmStatus(): Promise<string> {
  const [on, c] = await Promise.all([dmOn(), currentCampaign()]);
  const since = new Date(Date.now() - 86400_000).toISOString();
  const q = () => db().from("ig_comment_dm").select("comment_id", { count: "exact", head: true });
  const [all, day, fail] = await Promise.all([
    q().eq("status", "sent"),
    q().eq("status", "sent").gte("created_at", since),
    db().from("ig_comment_dm").select("note, created_at").eq("status", "failed").order("created_at", { ascending: false }).limit(1),
  ]);
  if (all.error) return "📩 댓글 DM 기록 표가 아직 없어요 — Supabase에 0015_ig_dm.sql 을 실행해 주세요.";
  const lastFail = fail.data?.[0] as { note?: string; created_at: string } | undefined;
  return [
    `📩 인스타 댓글 → DM 자동 보내기: ${on ? "켜짐 ✅" : "꺼짐 ⏸"}`,
    `보낼 자료: ${c.title_ko}`,
    `보낸 DM: 최근 24시간 ${day.count ?? 0}통 · 전체 ${all.count ?? 0}통`,
    lastFail ? `마지막 실패: ${lastFail.created_at.slice(5, 16).replace("T", " ")} (UTC) — ${lastFail.note ?? ""}` : "",
    "",
    on ? "끄기 = /dm off" : "켜기 = /dm on",
  ].filter((l, i) => l || i > 3).join("\n");
}
export async function setDm(on: boolean) { await setSetting("ig_dm", on ? "on" : "off"); }
