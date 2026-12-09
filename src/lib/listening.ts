import "server-only";
import { db, logEvent } from "./db";
import { CHANNEL, SIGN, postQuizPoll, tagLine, type ChannelPost } from "./channel";
import { LISTENING, type ListenSeed } from "./contentsync";
import { getSetting, setSetting } from "./settings";
import { tgCall } from "./tg";

// 듣기 문제 (2026-12-09): 대본은 우리가 새로 쓰고(content/*.json), 목소리는 대표·혜승 님이 녹음.
// 녹음 = 봇에 /rec → 대본이 옴 → 음성 메시지로 답 → 저장되고 다음 대본. 다른 사람이 녹음한 음성을 봇에 전달해도 됨.
// 상태는 settings 에: voice:<key> = 음성 file_id · listen:<key> = 올린 날. (표를 새로 만들지 않음)

type TgRes = { ok: boolean; description?: string; result?: { message_id?: number } };

export async function listeningState(): Promise<{ key: string; recorded: boolean; posted: boolean; item: ListenSeed }[]> {
  return Promise.all(LISTENING.map(async (item) => {
    const [v, p] = await Promise.all([getSetting(`voice:${item.key}`), getSetting(`listen:${item.key}`)]);
    return { key: item.key, recorded: !!v, posted: !!p, item };
  }));
}

// ───────── 대표: 녹음 ─────────
export async function sendScript(chatId: number, which?: number) {
  const st = await listeningState();
  const i = which ? which - 1 : st.findIndex((s) => !s.recorded);
  const s = st[i];
  if (!s) {
    await tgCall("sendMessage", { chat_id: chatId, text: which ? `${which}번 대본이 없어요. 1~${st.length} 중에서 골라 주세요.` : `🎧 대본 ${st.length}개 녹음이 모두 끝났어요. 다시 녹음하려면 /rec 1 처럼 번호를 붙여 주세요.` });
    return;
  }
  await setSetting("rec_wait", s.key);
  await tgCall("sendMessage", { chat_id: chatId,
    text: `🎙 듣기 대본 ${i + 1}/${st.length} · ${s.item.level}\n\n${s.item.script}\n\n───\n이 대화방에 음성 메시지로 읽어서 보내 주세요.\n• "남자:", "여자:"는 읽지 말고 대사만, 조금 천천히\n• 남녀 대화는 두 분이 나눠 읽으면 제일 좋아요\n• 다른 분이 녹음한 음성 메시지를 여기로 전달해도 돼요` });
}

export async function saveVoice(chatId: number, fileId: string) {
  const key = await getSetting("rec_wait");
  const i = LISTENING.findIndex((x) => x.key === key);
  if (i < 0) { await tgCall("sendMessage", { chat_id: chatId, text: "🎙 듣기 문제 녹음이면 먼저 /rec 를 보내 대본을 받아 주세요." }); return; }
  await setSetting(`voice:${key}`, fileId);
  await setSetting("rec_wait", "-");
  await logEvent(chatId, "listening", key, "녹음 저장");
  await tgCall("sendMessage", { chat_id: chatId, text: `✅ 대본 ${i + 1} 녹음을 저장했어요. 화요일 14시(타슈켄트)에 순서대로 올라가요.\n다시 녹음하려면 /rec ${i + 1}` });
  if ((await listeningState()).some((s) => !s.recorded)) await sendScript(chatId);
}

// ───────── 화요일 14시: 녹음된 것 중 아직 안 올린 첫 문제 (없으면 null → 읽기 문제로) ─────────
export async function postNextListening(): Promise<string | null> {
  const s = (await listeningState()).find((x) => x.recorded && !x.posted);
  if (!s) return null;
  const x = s.item;
  const voice = await getSetting(`voice:${s.key}`);
  const type = x.source.split(" · ").slice(1).join(" · ");
  const v = (await tgCall("sendVoice", { chat_id: CHANNEL, voice, disable_notification: true,
    caption: `🎧 ${x.level} · ${type}\n\nAvval savol va javoblarni o‘qing, keyin 2 marta tinglang.${tagLine("listening")}${SIGN}` })) as TgRes;
  if (!v.ok) return `듣기 실패: ${v.description}`;
  const post: ChannelPost = {
    id: 0, source: x.source, level: x.level, passage: null, question: x.question, options: x.options, correct: x.correct,
    explain_short: x.explain_short, explain_full: `${x.explain_full ?? ""}\n\n📄 ${x.script}`, sort: x.sort,
    status: "posted", poll_message_id: null, posted_at: null, answered_at: null, created_at: "",
  };
  const r = await postQuizPoll(post, { icon: "🎧", replyTo: v.result?.message_id, quiet: true });
  if (!r.ok) return `듣기 문제 실패: ${r.error}`;
  await setSetting(`listen:${s.key}`, new Date().toISOString());
  // 주간 모음·자료실에도 들어가게 퀴즈 표에 '올린 문제'로 기록
  await db().from("channel_posts").insert({
    source: x.source, level: x.level, question: x.question, options: x.options, correct: x.correct,
    explain_short: x.explain_short, explain_full: x.explain_full, sort: x.sort, status: "posted",
    posted_at: new Date().toISOString(), poll_message_id: r.messageId, passage_message_id: v.result?.message_id ?? null,
  });
  return `듣기 올림(${s.key})`;
}
