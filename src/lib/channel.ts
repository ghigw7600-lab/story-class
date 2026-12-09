import "server-only";
import { db, logEvent } from "./db";
import { tgCall } from "./tg";
import { BOT_USERNAME } from "./env";

// 봇이 글을 올리는 채널 — 환경변수 CHANNEL_ID가 없으면 @storytopik
export const CHANNEL = (process.env.CHANNEL_ID ?? "").trim() || "@storytopik";
// 모든 채널 글 끝에 붙는 서명 — 다른 채널로 퍼져도 우리 채널이 보이게
// 채널 검색용 해시태그 (2026-12-03, ONLINE TOPIK #유형별처럼) — 누르면 같은 종류 글이 모여 보임
export const HASHTAGS: Record<string, string> = {
  expression: "#오늘의표현", grammar: "#문법", word: "#어휘", tip: "#TOPIK팁",
  writing: "#쓰기", listening: "#듣기", reading: "#읽기", past: "#기출",
  kpop: "#KPOP", drama: "#드라마", real: "#실제한국어", proverb: "#속담", pdf: "#PDF",
  mistake: "#오답노트", korea: "#한국생활", study: "#한국유학", topikinfo: "#TOPIK정보",
};
export const tagLine = (...keys: (string | null | undefined)[]) => {
  const t = [...new Set(keys.map((k) => (k ? HASHTAGS[k] ?? (k.startsWith("#") ? k : "") : "")).filter(Boolean))];
  return t.length ? `\n\n${t.join(" ")}` : "";
};
export const SIGN = `\n\n🇰🇷 ${CHANNEL.startsWith("@") ? CHANNEL : "@storytopik"} — TOPIK · Koreys tili`;

export type ChannelPost = {
  id: number; source: string | null; level: string | null; passage: string | null;
  question: string; options: string[]; correct: number;
  explain_short: string | null; explain_full: string | null; sort: number;
  status: "queued" | "posted" | "answered" | "skipped";
  poll_message_id: number | null; posted_at: string | null; answered_at: string | null; created_at: string;
};
export const POST_COLS = "id,source,level,passage,question,options,correct,explain_short,explain_full,sort,status,poll_message_id,posted_at,answered_at,created_at";

export const NUM = ["①", "②", "③", "④"];
const HOUR = 60 * 60 * 1000;

type TgResult = { ok: boolean; description?: string; result?: { message_id?: number } };

// 수업 봇으로 가는 버튼 (주간 정답 모음 아래)
const botButton = () => BOT_USERNAME
  ? { reply_markup: { inline_keyboard: [[{ text: "📚 STORY Korean · TOPIK darslari", url: `https://t.me/${BOT_USERNAME}?start=channel` }]] } }
  : {};

// ───────── 퀴즈 시간대 (2026-12-09 리부트) ─────────
// 순서(sort) 번호로 나눔: ~1999 = 아침 워밍업(2~3급, 짧게) · 2000번대 = 저녁 3급 목표 · 3000번대 = 낮 읽기 지문 · 4000번대 = 듣기(listening.ts)
export type QuizSlot = "early" | "evening" | "reading";
export const SLOT_RANGE: Record<QuizSlot, [number, number]> = { early: [-1_000_000, 2000], evening: [2000, 3000], reading: [3000, 4000] };
const ICON: Record<QuizSlot, string> = { early: "☀️", evening: "🎯", reading: "📖" };
export const slotOf = (sort: number): QuizSlot => (sort >= 3000 ? "reading" : sort >= 2000 ? "evening" : "early");

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// "STORY 연습문제 · 읽기 1–2번 유형 · 문법" → "읽기 1–2번 유형 · 문법"
const typeOf = (source: string | null) => (source?.startsWith("STORY 연습문제 · ") ? source.slice("STORY 연습문제 · ".length) : "");

// 일요일: 이번 주 3급 문제 정답·해설 모음
export async function postWeeklyRecap(): Promise<string> {
  const sb = db();
  const { data } = await sb.from("channel_posts").select(POST_COLS).eq("status", "posted").order("posted_at", { ascending: false }).limit(40);
  const all = ((data ?? []) as ChannelPost[]).reverse();
  // 모음에는 3급 문제만(아침 워밍업은 빼고) — 없으면 있는 것 중 최근 10개
  const main = all.filter((p) => p.sort >= 2000);
  const list = (main.length ? main : all).slice(-10);
  if (!list.length) return "이번 주 모음에 넣을 문제가 없어요";
  const items = list.map((p, i) => {
    const lines = p.question.split("\n").filter(Boolean);
    const q = p.passage ? `📖 ${p.passage.split("\n")[0]}` : lines.slice(lines.length > 1 ? 1 : 0).join(" ");
    return `${i + 1}) ${q.length > (p.passage ? 50 : 110) ? `${q.slice(0, p.passage ? 49 : 109)}…` : q}\n✅ ${p.options[p.correct] ?? ""}${p.explain_short ? `\n💡 ${p.explain_short}` : ""}`;
  });
  let text = `📚 Haftalik takrorlash · 이번 주 3급 문제\n\nShu haftadagi ${list.length} ta savol. Qaysi birida xato qilgan edingiz? Saqlab qo‘ying 📌\n\n${items.join("\n\n")}`;
  if (text.length + SIGN.length > 4000) text = text.slice(0, 4000 - SIGN.length - 1) + "…";
  const r = (await tgCall("sendMessage", { chat_id: CHANNEL, text: text + SIGN, ...botButton() })) as TgResult;
  if (!r.ok) return `주간 모음 실패: ${r.description ?? "알 수 없음"}`;
  await sb.from("channel_posts").update({ status: "answered", answered_at: new Date().toISOString(), answer_message_id: r.result?.message_id ?? null }).in("id", all.map((p) => p.id));
  return `주간 정답 모음 올림(${list.length}문제)`;
}

// 퀴즈 투표 + (새 문제면) 바로 아래에 가린 글로 '오답 해설' — 답을 누른 뒤 눌러서 펼쳐 봄
export async function postQuizPoll(p: ChannelPost, o: { icon: string; replyTo?: number | null; quiet?: boolean }): Promise<{ ok: boolean; error?: string; messageId: number | null }> {
  const type = typeOf(p.source);
  const head = p.level ? `${o.icon} ${p.level}${type ? ` · ${type}` : ""}\n` : "";
  const r = (await tgCall("sendPoll", {
    chat_id: CHANNEL,
    question: (head.length + p.question.length <= 300 ? head + p.question : p.question).slice(0, 300),
    options: p.options.slice(0, 10).map((t) => ({ text: t.slice(0, 100) })),
    type: "quiz",
    correct_option_id: p.correct,
    is_anonymous: true,
    disable_notification: !!o.quiet,
    ...(p.explain_short ? { explanation: p.explain_short.slice(0, 200) } : {}),
    ...(o.replyTo ? { reply_parameters: { message_id: o.replyTo, allow_sending_without_reply: true } } : {}),
  })) as TgResult;
  if (!r.ok) return { ok: false, error: r.description ?? "알 수 없음", messageId: null };
  const id = r.result?.message_id ?? null;
  if (p.sort >= 2000 && p.explain_full) {
    await tgCall("sendMessage", {
      chat_id: CHANNEL, parse_mode: "HTML", disable_notification: true, link_preview_options: { is_disabled: true },
      text: `🔍 <b>Nega boshqa javoblar xato?</b>\nAvval javob bering, keyin ustiga bosing 👇\n\n<tg-spoiler>${esc(p.explain_full)}</tg-spoiler>\n\n💬 Savolingiz bo‘lsa, izohda yozing.`,
      ...(id ? { reply_parameters: { message_id: id, allow_sending_without_reply: true } } : {}),
    });
  }
  return { ok: true, messageId: id };
}

// 창고의 문제 하나 올리기 (지문이 있으면 지문 먼저)
async function postQuiz(p: ChannelPost, quiet: boolean): Promise<string> {
  const slot = slotOf(p.sort);
  let passageId: number | null = null;
  if (p.passage) {
    const type = typeOf(p.source);
    const r = (await tgCall("sendMessage", { chat_id: CHANNEL, disable_notification: quiet, text: `${ICON[slot]} ${p.level ?? "TOPIK"}${type ? ` · ${type}` : " · 오늘의 문제"}\n\n${p.passage}${slot === "reading" ? tagLine("reading") : ""}${SIGN}` })) as TgResult;
    if (!r.ok) return `지문 글 실패(#${p.id}): ${r.description ?? "알 수 없음"}`;
    passageId = r.result?.message_id ?? null;
  }
  const r = await postQuizPoll(p, { icon: ICON[slot], replyTo: passageId, quiet: quiet || !!passageId });
  if (!r.ok) return `문제 올리기 실패(#${p.id}): ${r.error}`;
  await db().from("channel_posts").update({ status: "posted", posted_at: new Date().toISOString(), poll_message_id: r.messageId, passage_message_id: passageId }).eq("id", p.id);
  return `문제 올림(#${p.id} ${p.level ?? ""})`;
}

// 그 시간대 창고의 다음 문제. 없으면 null
export async function postNextQuiz(slot: QuizSlot, quiet = true): Promise<string | null> {
  const [a, b] = SLOT_RANGE[slot];
  const { data } = await db().from("channel_posts").select(POST_COLS).eq("status", "queued").gte("sort", a).lt("sort", b).order("sort").order("id").limit(1).maybeSingle();
  if (!data) return null;
  const r = await postQuiz(data as ChannelPost, quiet);
  await logEvent(null, "channel", slot, r);
  return r;
}

// 저녁 18시(타슈켄트): 월~토 = 3급 목표 퀴즈 + 오답 해설 / 일요일 = 이번 주 정답 모음
// force = 대표가 [지금 올리기]를 눌렀을 때 (요일 검사 없이 퀴즈 1개)
export async function runDaily(force = false): Promise<string[]> {
  const out: string[] = [];
  if (!force && new Date(Date.now() + 5 * HOUR).getUTCDay() === 0) out.push(await postWeeklyRecap());
  else out.push((await postNextQuiz("evening", false)) ?? (await postNextQuiz("early", false)) ?? "창고에 올릴 문제가 없어요 — Claude 대화에서 \"다음 묶음 만들어줘\"라고 해 주세요");
  await logEvent(null, "channel", CHANNEL, out.join(" · "));
  return out;
}

// 채널 연결 점검: 봇이 채널 관리자로 글을 쓸 수 있는지
export async function channelCheck(): Promise<{ ok: boolean; title?: string; error?: string }> {
  const chat = (await tgCall("getChat", { chat_id: CHANNEL })) as { ok: boolean; description?: string; result?: { id: number; title?: string } };
  if (!chat.ok || !chat.result) return { ok: false, error: chat.description ?? "채널을 찾지 못했어요" };
  const me = (await tgCall("getMe", {})) as { result?: { id: number } };
  if (!me.result) return { ok: false, title: chat.result.title, error: "봇 정보를 못 읽었어요 (BOT_TOKEN 확인)" };
  const m = (await tgCall("getChatMember", { chat_id: CHANNEL, user_id: me.result.id })) as { ok: boolean; result?: { status: string; can_post_messages?: boolean } };
  const st = m.result?.status;
  if (st === "creator" || (st === "administrator" && m.result?.can_post_messages)) return { ok: true, title: chat.result.title };
  return { ok: false, title: chat.result.title, error: st === "administrator" ? "봇이 관리자지만 '메시지 게시' 권한이 꺼져 있어요" : "봇이 채널 관리자가 아니에요" };
}
