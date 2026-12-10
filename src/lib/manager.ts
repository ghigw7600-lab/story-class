import "server-only";
import { after } from "next/server";
import { db, logEvent } from "./db";
import { MANAGER_BOT_TOKEN, OWNER_IDS, isOwnerId } from "./env";
import { mgrCall } from "./tg";
import { notifyOwners } from "./notify";
import { getSetting, setSetting } from "./settings";
import { NEWS_COLS, postNews, type NewsItem } from "./news";
import { connectIg, igStatus } from "./instagram";
import { MAX_TG_DOWNLOAD, VIDEO_COLS, processVideo, type Video } from "./videos";
import { answerQuestion, closeQuestion, getQuestion, openQuestions, questionCard } from "./questions";

// STORY 매니저 봇 (2026-12-09, 대표 "매니저 역할의 봇을 따로") — 대표 전용 관제실.
//  ① 소식 초안 승인: 매일 Claude 예약 작업이 모은 초안(content/news) → 카드 → [승인] [버리기] [고치기] [지금 올리기]
//  ② 영상: 이 봇에 영상을 보내면 → 인스타 릴스(@story.topik)·@storytopik 채널, 지금 또는 예약
//  ③ /ig 토큰 = 인스타 연결 · /drafts · /videos · /cancel
// 학생은 쓰지 않음 (대표 외엔 안내만). 채널 글 대부분은 기존 수업 봇이 올리고, 영상만 이 봇이 올림(텔레그램 영상 번호가 봇마다 달라서).

type From = { id: number; first_name?: string };
type FileRef = { file_id: string; file_unique_id?: string; file_size?: number; duration?: number; width?: number; height?: number; mime_type?: string };
export type MMsg = { message_id: number; chat: { id: number; type: string }; from?: From; text?: string; caption?: string; video?: FileRef; document?: FileRef; animation?: FileRef };
export type MCb = { id: string; from: From; data?: string; message?: { message_id: number; chat: { id: number } } };
type TgRes = { ok: boolean; description?: string; result?: { message_id?: number } };

export const hasManager = () => !!MANAGER_BOT_TOKEN;
const HOUR = 3600_000;
const send = (chat: number, text: string, kb?: unknown) => mgrCall("sendMessage", { chat_id: chat, text: text.slice(0, 4096), link_preview_options: { is_disabled: true }, ...(kb ? { reply_markup: kb } : {}) }) as Promise<TgRes>;
const edit = (chat: number, mid: number, text: string, kb?: unknown) => mgrCall("editMessageText", { chat_id: chat, message_id: mid, text: text.slice(0, 4096), link_preview_options: { is_disabled: true }, ...(kb ? { reply_markup: kb } : {}) });

// 대표에게 알림 — 매니저 봇이 없으면 수업 봇으로
export async function mgrNotify(text: string, kb?: unknown) {
  if (!hasManager()) return notifyOwners(text);
  await Promise.all(OWNER_IDS.map((id) => send(id, text, kb)));
}

// ───────── ① 소식 카드 ─────────
export const NEWS_KIND_KO: Record<string, string> = { topik: "📝 TOPIK", visa: "🛂 비자·출입국", study: "🎓 유학·장학금", korea: "🇰🇷 한국 생활·일자리", kculture: "🎬 K-pop·드라마·영화", culture: "🎬 문화" };
const APPROVED_NOTE = "✔ 승인 — 한국 시간 오후 4시(타슈켄트 12시)에 하루 1개씩 차례로 올라가요. 한국 생활 소식은 3일, K-컬처는 2일 간격.";

function newsCard(n: NewsItem, note = "") {
  const text = [
    `📰 소식 초안 #${n.id} · ${NEWS_KIND_KO[n.kind ?? ""] ?? n.kind ?? ""}`,
    `🇰🇷 ${n.title_ko ?? ""}`, n.summary_ko ?? "", "",
    "━━ 채널에 올라갈 글 ━━", n.title_uz ?? "", "", n.body_uz ?? "", "",
    `🔗 ${n.source_name ?? ""}`, note ? `\n${note}` : "",
  ].join("\n");
  const open = n.status === "draft" || n.status === "approved";
  const kb = { inline_keyboard: [
    ...(open ? [
      [{ text: n.status === "approved" ? "✔ 승인됨" : "✔ 승인", callback_data: `n:${n.id}:ok` }, { text: "✖ 버리기", callback_data: `n:${n.id}:no` }],
      [{ text: "✏️ 우즈벡어 고치기", callback_data: `n:${n.id}:ed` }, { text: "📤 지금 올리기", callback_data: `n:${n.id}:now` }],
    ] : []),
    ...(/^https?:\/\//.test(n.url) ? [[{ text: "🔗 원문 보기", url: n.url }]] : []),
  ] };
  return { text, kb };
}

export async function sendNewsCards(items: NewsItem[]) {
  if (!hasManager() || !items.length) return;
  for (const id of OWNER_IDS) {
    await send(id, `📰 새 소식 초안 ${items.length}개가 왔어요. 확인하고 [승인]을 눌러 주세요.`);
    for (const n of items) { const c = newsCard(n); await send(id, c.text, c.kb); }
  }
}

async function onNews(chat: number, mid: number, uid: number, id: number, act: string, cbId: string) {
  const sb = db();
  const get = async () => (await sb.from("news_items").select(NEWS_COLS).eq("id", id).maybeSingle()).data as NewsItem | null;
  let n = await get();
  if (!n) { await mgrCall("answerCallbackQuery", { callback_query_id: cbId, text: "없는 초안이에요" }); return; }
  let note = "";
  if (act === "ok") { await sb.from("news_items").update({ status: "approved", decided_by: uid }).eq("id", id).in("status", ["draft", "approved"]); note = APPROVED_NOTE; }
  else if (act === "no") { await sb.from("news_items").update({ status: "rejected", decided_by: uid }).eq("id", id).in("status", ["draft", "approved"]); note = "✖ 버렸어요 (안 올라가요)"; }
  else if (act === "now") {
    if (n.status === "posted") note = "이미 올라간 소식이에요";
    else { const r = await postNews(n); note = r.ok ? "📤 채널에 올렸어요" : `❌ 올리기 실패: ${r.error}`; }
  } else if (act === "ed") {
    await setSetting(`mgr_wait:${uid}`, `news:${id}`);
    await mgrCall("answerCallbackQuery", { callback_query_id: cbId });
    await send(chat, `✏️ 소식 #${id}의 우즈벡어를 고쳐서 보내 주세요.\n첫 줄 = 제목, 그 아래 = 본문\n(지금 글을 길게 눌러 복사한 뒤 고치면 편해요 · 취소: /cancel)`);
    return;
  }
  await mgrCall("answerCallbackQuery", { callback_query_id: cbId, text: note.slice(0, 190) });
  await logEvent(uid, "news", String(id), `매니저: ${act}`);
  n = await get();
  if (n) { const c = newsCard(n, note); await edit(chat, mid, c.text, c.kb); }
}

// ───────── ② 영상 카드 ─────────
// 예약 시간 = 예약 실행(cron)이 도는 타슈켄트 18시·21시 중 다음 3개 (Vercel 무료 요금제라 그 시각 이후 1시간 안에 올라감)
function slots(now = Date.now()): number[] {
  const t = new Date(now + 5 * HOUR);
  const out: number[] = [];
  for (let d = 0; d < 3; d++) for (const h of [18, 21]) {
    const ms = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + d, h) - 5 * HOUR;
    if (ms > now + 20 * 60_000 && out.length < 3) out.push(Math.floor(ms / 1000));
  }
  return out;
}
const kst = (ms: number, long = false) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  const tash = (Number(p.hour) + 20) % 24;
  return long ? `${p.month}/${p.day}(${p.weekday}) ${p.hour}시 (한국) · 타슈켄트 ${tash}시` : `${p.month}/${p.day} ${p.hour}시`;
};

function videoCard(v: Video) {
  const big = (v.file_size ?? 0) > MAX_TG_DOWNLOAD;
  const info = [v.file_size ? `${(v.file_size / 1048576).toFixed(1)}MB` : "", v.duration ? `${Math.floor(v.duration / 60)}:${String(v.duration % 60).padStart(2, "0")}` : ""].filter(Boolean).join(" · ");
  const where = [v.to_ig && "📸 인스타", v.to_channel && "📢 채널"].filter(Boolean).join(" + ") || "없음";
  const when = v.publish_at ? kst(Date.parse(v.publish_at), true) : "지금";
  const STATUS: Record<string, string> = { scheduled: `⏰ 예약됨 — ${when}`, working: "⏳ 올리는 중…", done: "✅ 올렸어요", failed: `❌ 실패: ${v.error ?? ""}`, cancelled: "✖ 취소했어요" };
  const text = [
    `🎬 영상 #${v.id}${info ? ` · ${info}` : ""}`, "",
    `✍️ 설명글:\n${v.caption || "(없음 — 기본 문구로 올라가요. [✍️ 설명글]을 누르고 글을 보내면 바뀌어요)"}`, "",
    `📍 올릴 곳: ${where}`, `🕘 시간: ${when}`,
    big ? "\n⚠️ 20MB가 넘어서 인스타는 못 올려요(텔레그램 봇 제한). 폰에서 '파일'이 아니라 '동영상'으로 보내면 보통 작아져요." : "",
    v.status !== "draft" ? `\n${STATUS[v.status] ?? v.status}` : "\n올릴 곳과 시간을 고른 뒤 [✔ 확정]을 눌러 주세요.",
  ].join("\n");
  if (v.status === "scheduled") return { text, kb: { inline_keyboard: [[{ text: "✖ 예약 취소", callback_data: `v:${v.id}:x` }]] } };
  if (v.status !== "draft") return { text, kb: undefined };
  const sel = v.publish_at ? Math.floor(Date.parse(v.publish_at) / 1000) : 0;
  const times = slots();
  if (sel && !times.includes(sel)) times.unshift(sel);
  const tb = (s: number) => ({ text: `${sel === s ? "🔘" : "⚪"} ${s ? kst(s * 1000) : "지금"}`, callback_data: `v:${v.id}:t:${s}` });
  const kb = { inline_keyboard: [
    [{ text: `${v.to_ig ? "✅" : "⬜"} 📸 인스타`, callback_data: `v:${v.id}:ig` }, { text: `${v.to_channel ? "✅" : "⬜"} 📢 채널`, callback_data: `v:${v.id}:ch` }],
    [tb(0), ...(times[0] ? [tb(times[0])] : [])],
    times.slice(1, 3).map(tb),
    [{ text: "✍️ 설명글", callback_data: `v:${v.id}:cap` }, { text: "✔ 확정", callback_data: `v:${v.id}:go` }, { text: "✖ 취소", callback_data: `v:${v.id}:x` }],
  ].filter((r) => r.length) };
  return { text, kb };
}

async function getVideo(id: number) {
  return (await db().from("manager_videos").select(VIDEO_COLS).eq("id", id).maybeSingle()).data as Video | null;
}
async function saveVideo(id: number, patch: Partial<Video>) {
  const { data } = await db().from("manager_videos").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id).select(VIDEO_COLS).maybeSingle();
  return data as Video | null;
}

async function onVideoMsg(m: MMsg, f: FileRef, uid: number) {
  const big = (f.file_size ?? 0) > MAX_TG_DOWNLOAD;
  const { data, error } = await db().from("manager_videos").insert({
    owner_tg: uid, tg_file_id: f.file_id, tg_unique_id: f.file_unique_id ?? null, file_size: f.file_size ?? null,
    duration: f.duration ?? null, width: f.width ?? null, height: f.height ?? null,
    caption: (m.caption ?? "").trim() || null, to_ig: !big, to_channel: true,
  }).select(VIDEO_COLS).single();
  if (error || !data) { await send(m.chat.id, "❌ 영상을 저장하지 못했어요 — Supabase에 0013_manager.sql을 실행했는지 확인해 주세요."); return; }
  const v = data as Video;
  const c = videoCard(v);
  const r = await send(m.chat.id, c.text, c.kb);
  if (r.result?.message_id) await saveVideo(v.id, { card_message_id: r.result.message_id });
}

async function onVideoCb(chat: number, mid: number, uid: number, id: number, act: string, arg: string | undefined, cbId: string) {
  let v = await getVideo(id);
  const answer = (text = "", alert = false) => mgrCall("answerCallbackQuery", { callback_query_id: cbId, text, show_alert: alert });
  if (!v) { await answer("없는 영상이에요"); return; }
  if (act === "x") {
    if (v.status === "draft" || v.status === "scheduled") v = await saveVideo(id, { status: "cancelled" });
    else { await answer("이미 올리는 중이거나 끝났어요", true); return; }
  } else if (v.status !== "draft") { await answer("이미 확정한 영상이에요"); return; }
  else if (act === "ig") {
    if (!v.to_ig && (v.file_size ?? 0) > MAX_TG_DOWNLOAD) { await answer("20MB가 넘어서 인스타는 못 올려요. 폰에서 '동영상'으로 다시 보내 주세요.", true); return; }
    v = await saveVideo(id, { to_ig: !v.to_ig });
  } else if (act === "ch") v = await saveVideo(id, { to_channel: !v.to_channel });
  else if (act === "t") v = await saveVideo(id, { publish_at: Number(arg) ? new Date(Number(arg) * 1000).toISOString() : null });
  else if (act === "cap") {
    await setSetting(`mgr_wait:${uid}`, `video:${id}`);
    await answer();
    await send(chat, `✍️ 영상 #${id}의 설명글을 보내 주세요 (우즈벡어). 인스타·채널에 같이 쓰여요.\n취소: /cancel`);
    return;
  } else if (act === "go") {
    if (!v.to_ig && !v.to_channel) { await answer("올릴 곳을 하나 이상 골라 주세요", true); return; }
    const now = !v.publish_at || Date.parse(v.publish_at) <= Date.now() + 60_000;
    v = await saveVideo(id, { status: "scheduled", publish_at: now ? new Date().toISOString() : v.publish_at });
    if (now && v) { const vv = v; after(() => processVideo(vv, 240_000).then(() => undefined).catch(() => undefined)); }
    await logEvent(uid, "video", String(id), now ? "지금 올리기" : `예약 ${v?.publish_at}`);
    await answer(now ? "올리는 중이에요. 끝나면 알려 드릴게요." : "예약했어요");
    if (v) { const c = videoCard(now ? { ...v, status: "working" } : v); await edit(chat, mid, c.text, c.kb); }
    return;
  }
  await answer();
  if (v) { const c = videoCard(v); await edit(chat, mid, c.text, c.kb); }
}

// ───────── 대기 중인 글(고치기·설명글) ─────────
async function onWaitText(chat: number, uid: number, wait: string, text: string): Promise<boolean> {
  const [kind, idStr] = wait.split(":");
  const id = Number(idStr);
  if (!id) return false;
  await setSetting(`mgr_wait:${uid}`, "-");
  if (kind === "news") {
    const [title, ...rest] = text.split("\n");
    const body = rest.join("\n").trim();
    if (!body) { await send(chat, "첫 줄 = 제목, 그 아래 = 본문으로 보내 주세요. 다시 [✏️ 우즈벡어 고치기]를 눌러 주세요."); return true; }
    const { data } = await db().from("news_items").update({ title_uz: title.trim().slice(0, 120), body_uz: body.slice(0, 700) }).eq("id", id).in("status", ["draft", "approved"]).select(NEWS_COLS).maybeSingle();
    if (!data) { await send(chat, "이미 올라갔거나 버린 소식이라 못 고쳤어요."); return true; }
    const c = newsCard(data as NewsItem, "✏️ 고쳤어요. 맞으면 [승인]을 눌러 주세요.");
    await send(chat, c.text, c.kb);
    return true;
  }
  if (kind === "q") {
    const r = await answerQuestion(id, text.slice(0, 3500), uid);
    await send(chat, r.text);
    if (r.q) { const c = questionCard(r.q); await send(chat, c.text, c.kb); }
    return true;
  }
  if (kind === "video") {
    const v = await getVideo(id);
    if (!v || v.status !== "draft") { await send(chat, "이미 확정한 영상이라 설명글을 못 바꿔요."); return true; }
    const nv = await saveVideo(id, { caption: text.slice(0, 2000) });
    if (nv) { const c = videoCard(nv); const r = await send(chat, c.text, c.kb); if (r.result?.message_id) await saveVideo(id, { card_message_id: r.result.message_id }); }
    return true;
  }
  return false;
}

// ───────── 상태·목록 ─────────
async function status(chat: number, origin: string) {
  const sb = db();
  const [{ count: drafts }, { count: vids }, ig, lastRun] = await Promise.all([
    sb.from("news_items").select("id", { count: "exact", head: true }).eq("status", "draft"),
    sb.from("manager_videos").select("id", { count: "exact", head: true }).in("status", ["scheduled", "working"]),
    igStatus(), getSetting("news_last_sync"),
  ]);
  await send(chat, [
    "🤖 STORY 매니저",
    "",
    `❓ 답 기다리는 학생 질문: ${(await openQuestions(50)).list.length}개 → /questions`,
    `📰 확인 기다리는 소식: ${drafts ?? 0}개 → /drafts`,
    `🎬 예약·처리 중인 영상: ${vids ?? "?"}개 → /videos`,
    `📸 인스타: ${ig}`,
    `🗞 소식 조사: 매일 오전 9시 40분(한국) Claude가 모아서 낮 12시쯤 여기로 보내요${lastRun ? ` · 마지막 ${lastRun.slice(5, 16).replace("T", " ")}` : ""}`,
    "",
    "영상을 이 대화방에 보내면 인스타·채널에 올릴 수 있어요 (설명글은 영상 캡션으로 같이 보내도 돼요).",
  ].join("\n"), { inline_keyboard: [[{ text: "⚙️ 관리 화면", web_app: { url: `${origin}/app?to=/admin/news` } }]] });
}

async function listDrafts(chat: number) {
  const { data } = await db().from("news_items").select(NEWS_COLS).eq("status", "draft").order("created_at").order("id").limit(6);
  const list = (data ?? []) as NewsItem[];
  if (!list.length) { await send(chat, "📰 확인 기다리는 소식이 없어요."); return; }
  for (const n of list) { const c = newsCard(n); await send(chat, c.text, c.kb); }
}

async function listVideos(chat: number) {
  const { data, error } = await db().from("manager_videos").select(VIDEO_COLS).in("status", ["draft", "scheduled", "working", "failed"]).order("id", { ascending: false }).limit(5);
  if (error) { await send(chat, "영상 표가 아직 없어요 — Supabase에 0013_manager.sql을 실행해 주세요."); return; }
  if (!data?.length) { await send(chat, "🎬 예약된 영상이 없어요. 영상을 이 대화방에 보내 주세요."); return; }
  for (const v of data as Video[]) { const c = videoCard(v); await send(chat, c.text, c.kb); }
}

// ───────── 학생 질문 (봇 1:1방에서 받은 것) ─────────
async function onQuestionCb(chat: number, mid: number, uid: number, id: number, act: string, cbId: string) {
  if (act === "ans") {
    const q = await getQuestion(id);
    if (!q || q.status !== "open") { await mgrCall("answerCallbackQuery", { callback_query_id: cbId, text: "이미 답했거나 닫은 질문이에요", show_alert: true }); return; }
    await setSetting(`mgr_wait:${uid}`, `q:${id}`);
    await mgrCall("answerCallbackQuery", { callback_query_id: cbId });
    await send(chat, `✍️ 질문 #${id}에 보낼 답을 이 대화방에 써 주세요. 학생 1:1 대화방으로 그대로 가요.
(우즈벡어·한국어 모두 괜찮아요 · 그만두려면 /cancel)`);
    return;
  }
  if (act === "x") {
    const q = await closeQuestion(id);
    await mgrCall("answerCallbackQuery", { callback_query_id: cbId, text: q ? "닫았어요 (학생에게 알림 없음)" : "이미 처리된 질문이에요" });
    if (q) { const c = questionCard(q); await edit(chat, mid, c.text, c.kb); }
    return;
  }
  await mgrCall("answerCallbackQuery", { callback_query_id: cbId });
}

async function listQuestions(chat: number) {
  const { list, error } = await openQuestions();
  if (error) { await send(chat, "질문 표가 아직 없어요 — Supabase에 0014_storytopik.sql을 실행해 주세요."); return; }
  if (!list.length) { await send(chat, "❓ 답을 기다리는 학생 질문이 없어요."); return; }
  for (const q of list) { const c = questionCard(q); await send(chat, c.text, c.kb); }
}

// ───────── 들어온 메시지·버튼 ─────────
export async function onManagerMessage(m: MMsg, origin: string) {
  if (m.chat.type !== "private" || !m.from) return;
  const uid = m.from.id;
  if (!isOwnerId(uid)) { await send(m.chat.id, "Bu bot faqat STORY jamoasi uchun. Darslar va materiallar — @storykorean_bot 👈"); return; }
  const text = (m.text ?? "").trim();

  // 영상 (동영상 / 파일로 보낸 영상 / gif)
  const f = m.video ?? m.animation ?? (m.document?.mime_type?.startsWith("video/") ? m.document : undefined);
  if (f) return onVideoMsg(m, f, uid);

  if (/^\/ig(\s|$)/.test(text)) {
    await mgrCall("deleteMessage", { chat_id: m.chat.id, message_id: m.message_id }); // 토큰이 대화에 남지 않게
    const token = text.replace(/^\/ig\s*/, "").trim();
    if (!token) { await send(m.chat.id, "📸 /ig 뒤에 한 칸 띄우고 인스타 토큰을 붙여 보내 주세요. (보낸 메시지는 바로 지워져요)"); return; }
    const r = await connectIg(token);
    await logEvent(uid, "instagram", "connect", r.ok ? "연결" : "실패");
    await send(m.chat.id, r.text);
    return;
  }
  if (text === "/cancel") { await setSetting(`mgr_wait:${uid}`, "-"); await send(m.chat.id, "취소했어요."); return; }
  if (text === "/drafts") return listDrafts(m.chat.id);
  if (text === "/videos") return listVideos(m.chat.id);
  if (text === "/questions") return listQuestions(m.chat.id);
  if (text.startsWith("/start") || text === "/help") return status(m.chat.id, origin);

  const wait = await getSetting(`mgr_wait:${uid}`);
  if (text && wait && wait !== "-" && (await onWaitText(m.chat.id, uid, wait, text))) return;
  await status(m.chat.id, origin);
}

export async function onManagerCallback(c: MCb) {
  if (!isOwnerId(c.from.id) || !c.message) { await mgrCall("answerCallbackQuery", { callback_query_id: c.id }); return; }
  const [kind, idStr, act, arg] = (c.data ?? "").split(":");
  const id = Number(idStr);
  if (kind === "n") return onNews(c.message.chat.id, c.message.message_id, c.from.id, id, act, c.id);
  if (kind === "q") return onQuestionCb(c.message.chat.id, c.message.message_id, c.from.id, id, act, c.id);
  if (kind === "v") return onVideoCb(c.message.chat.id, c.message.message_id, c.from.id, id, act, arg, c.id);
  await mgrCall("answerCallbackQuery", { callback_query_id: c.id });
}
