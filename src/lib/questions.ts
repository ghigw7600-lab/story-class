import "server-only";
import { db, logEvent } from "./db";
import { MANAGER_BOT_TOKEN, OWNER_IDS } from "./env";
import { mgrCall, tgCall } from "./tg";
import { notifyOwners } from "./notify";

// 학생 질문 (2026-12-10, 대표 "봇으로 받은 질문은 어느 채팅방인지")
//  받는 곳 = @storykorean_bot 1:1 대화방만 (채널·그룹 아님 — 다른 학생에게 안 보임)
//  → 매니저 봇에 카드 [✍️ 답하기] [✖ 닫기] → 대표가 답을 쓰면 수업 봇이 학생 1:1방으로 보냄
// 사진·음성은 수업 봇 파일이라 매니저 봇이 못 보여 줌 → 수업 봇 대표 대화방으로 그대로 전달.
// 우즈벡어 문구는 현지인 확인 필요.

export type Question = {
  id: number; tg_id: number; name: string | null; username: string | null; kind: string;
  body: string | null; file_id: string | null; status: string; answer: string | null; created_at: string;
};
const COLS = "id, tg_id, name, username, kind, body, file_id, status, answer, created_at";

type From = { id: number; first_name?: string; username?: string };
type FileRef = { file_id: string };
type QMsg = { message_id?: number; chat: { id: number }; from?: From; text?: string; caption?: string; photo?: FileRef[]; voice?: FileRef; audio?: FileRef; document?: FileRef; video?: FileRef };

const KIND_KO: Record<string, string> = { text: "글", photo: "📷 사진", voice: "🎙 음성", other: "📎 파일" };
const kst = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600_000).toISOString().slice(5, 16).replace("T", " ");

export function questionCard(q: Question) {
  const who = `${q.name ?? "학생"}${q.username ? ` (@${q.username})` : ""} · ${q.tg_id}`;
  const text = [
    `❓ 학생 질문 #${q.id} · ${KIND_KO[q.kind] ?? q.kind} · ${kst(q.created_at)}`,
    `👤 ${who}`,
    "📍 받은 곳: @storykorean_bot 1:1 대화방 (다른 학생에게 안 보임)",
    "",
    q.body?.trim() || (q.kind === "text" ? "(빈 글)" : "(내용은 수업 봇 대화방에 전달했어요)"),
    ...(q.status === "answered" ? ["", "━━ 보낸 답 ━━", q.answer ?? ""] : []),
    ...(q.status === "closed" ? ["", "✖ 닫음 (답 안 함)"] : []),
  ].join("\n");
  const kb = q.status === "open"
    ? { inline_keyboard: [[{ text: "✍️ 답하기", callback_data: `q:${q.id}:ans` }, { text: "✖ 닫기", callback_data: `q:${q.id}:x` }]] }
    : { inline_keyboard: [] };
  return { text: text.slice(0, 4096), kb };
}

function fileOf(m: QMsg): { kind: string; file_id: string | null } {
  if (m.photo?.length) return { kind: "photo", file_id: m.photo[m.photo.length - 1].file_id };
  if (m.voice) return { kind: "voice", file_id: m.voice.file_id };
  const f = m.audio ?? m.document ?? m.video;
  if (f) return { kind: "other", file_id: f.file_id };
  return { kind: "text", file_id: null };
}

/** 학생 1:1 메시지를 질문으로 저장하고 대표에게 알림. 학생에게 받았다는 답을 보냄. */
export async function saveQuestion(m: QMsg, lang: "uz" | "ko"): Promise<boolean> {
  if (!m.from) return false;
  const { kind, file_id } = fileOf(m);
  const body = (m.text ?? m.caption ?? "").trim().slice(0, 3000) || null;
  if (!body && !file_id) return false;
  const { data, error } = await db().from("student_questions").insert({
    tg_id: m.from.id, name: m.from.first_name ?? null, username: m.from.username ?? null, kind, body, file_id,
  }).select(COLS).single();
  if (error || !data) return false;
  const q = data as Question;
  await logEvent(m.from.id, "question", "ask", `질문 #${q.id}`);

  await tgCall("sendMessage", {
    chat_id: m.chat.id,
    text: lang === "ko"
      ? "✅ 질문을 받았어요. 원장님이 확인하고 이 대화방으로 답을 보내 드려요. (다른 학생에게는 보이지 않아요)"
      : "✅ Savolingiz qabul qilindi. Direktor ko‘rib chiqib, javobni shu chatga yuboradi. (Boshqa o‘quvchilar ko‘rmaydi)",
  });

  // 사진·음성은 수업 봇 대표 대화방으로 그대로 전달 (매니저 봇은 이 파일을 못 씀)
  if (file_id && m.message_id) {
    await Promise.all(OWNER_IDS.map((id) => tgCall("forwardMessage", { chat_id: id, from_chat_id: m.chat.id, message_id: m.message_id })));
  }
  const c = questionCard(q);
  if (!MANAGER_BOT_TOKEN) { await notifyOwners(c.text + "\n\n(매니저 봇이 없어 답하기 버튼을 못 붙였어요)"); return true; }
  for (const id of OWNER_IDS) {
    const r = (await mgrCall("sendMessage", { chat_id: id, text: c.text, reply_markup: c.kb })) as { ok: boolean; result?: { message_id?: number } };
    if (r.ok && r.result?.message_id) await db().from("student_questions").update({ card_message_id: r.result.message_id }).eq("id", q.id);
  }
  return true;
}

export async function getQuestion(id: number) {
  const { data } = await db().from("student_questions").select(COLS).eq("id", id).maybeSingle();
  return (data as Question | null) ?? null;
}

/** 대표가 쓴 답을 학생 1:1방으로 보냄 */
export async function answerQuestion(id: number, answer: string, by: number): Promise<{ ok: boolean; text: string; q?: Question }> {
  const q = await getQuestion(id);
  if (!q) return { ok: false, text: "질문을 찾지 못했어요." };
  if (q.status !== "open") return { ok: false, text: "이미 답했거나 닫은 질문이에요." };
  const quote = q.body ? `❓ ${q.body.length > 300 ? q.body.slice(0, 300) + "…" : q.body}\n\n` : "";
  const r = (await tgCall("sendMessage", {
    chat_id: q.tg_id,
    text: `💬 Savolingizga javob / 질문에 대한 답\n\n${quote}${answer}`.slice(0, 4096),
  })) as { ok: boolean; description?: string };
  if (!r.ok) return { ok: false, text: `학생에게 못 보냈어요 (${r.description ?? "알 수 없음"}). 학생이 봇을 차단했을 수 있어요.` };
  const { data } = await db().from("student_questions")
    .update({ status: "answered", answer, answered_by: by, answered_at: new Date().toISOString() })
    .eq("id", id).select(COLS).single();
  await logEvent(by, "question", "answer", `질문 #${id} 답함`);
  return { ok: true, text: "✅ 학생 1:1 대화방으로 답을 보냈어요.", q: (data as Question) ?? undefined };
}

export async function closeQuestion(id: number) {
  const { data } = await db().from("student_questions").update({ status: "closed" }).eq("id", id).eq("status", "open").select(COLS).maybeSingle();
  return (data as Question | null) ?? null;
}

export async function openQuestions(limit = 10) {
  const { data, error } = await db().from("student_questions").select(COLS).eq("status", "open").order("created_at").limit(limit);
  return { list: (data ?? []) as Question[], error };
}
