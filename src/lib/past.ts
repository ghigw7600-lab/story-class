import "server-only";
import { db, logEvent } from "./db";
import { BOT_TOKEN } from "./env";
import { CHANNEL, SIGN, tagLine } from "./channel";
import { CARD_COLS4, type Card } from "./cards";
import { getSetting, autoApprove } from "./settings";
import { tgCall } from "./tg";

// 기출 1문제 해설 (2026-11-30, 대표 "한 문제씩 잘라서")
// 공개 기출(국립국제교육원 topik.go.kr)에서 한 문제만 그림·음원으로 잘라 출처와 함께 올리고, 우리 해설을 붙임.
// 파일 원본은 비공개 보관 채널에만 (주소는 공개하지 않음) → file_id로 다시 보냄.
// 순서: 화·목 14시 문제(그림 + 듣기면 음원, 버튼 없음 → 댓글로 답) → 같은 날 20시 정답·해설을 답장으로.

const HOUR = 3600_000;
type TgRes = { ok: boolean; description?: string; result?: { message_id?: number; photo?: { file_id: string }[]; audio?: { file_id: string }; document?: { file_id: string }; voice?: { file_id: string } } };
const SRC = "Manba: TOPIK (NIIED, topik.go.kr)";
const KIND_UZ: Record<string, string> = { listening: "듣기 — tinglash", reading: "읽기 — o‘qish", writing: "쓰기 — yozish" };

export const archiveChannel = () => getSetting("archive_channel", "");

// 대표 화면에서 올린 파일 하나 → 보관 채널에 올리고 file_id 저장. 파일 이름(확장자 뺀 것) = asset_key
export async function uploadAsset(file: File): Promise<string> {
  const archive = await archiveChannel();
  if (!archive) return "보관 채널이 아직 없어요 — 보관 채널 글 하나를 봇에게 전달해 주세요";
  if (!BOT_TOKEN) return "BOT_TOKEN 없음";
  const key = file.name.replace(/\.[^.]+$/, "");
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  const isImg = ["png", "jpg", "jpeg", "webp"].includes(ext);
  const isAudio = ["mp3", "m4a", "ogg", "wav"].includes(ext);
  if (!isImg && !isAudio) return `${file.name}: 그림(png·jpg) 또는 음원(mp3)만 받아요`;
  const { data: row } = await db().from("daily_cards").select("id").eq("kind", "past").eq("asset_key", key).maybeSingle();
  if (!row) return `${file.name}: 이 이름의 기출 글이 창고에 없어요 (SQL 먼저 실행)`;
  const f = new FormData();
  f.set("chat_id", archive);
  f.set("caption", `${key} · ${SRC}`);
  f.set(isImg ? "photo" : "audio", file, file.name);
  const r = (await (await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${isImg ? "sendPhoto" : "sendAudio"}`, { method: "POST", body: f, signal: AbortSignal.timeout(50000) })).json()) as TgRes;
  if (!r.ok) return `${file.name}: 보관 채널에 못 올렸어요 (${r.description}) — 봇이 보관 채널 관리자인지 확인`;
  const id = isImg ? r.result?.photo?.at(-1)?.file_id : r.result?.audio?.file_id ?? r.result?.document?.file_id ?? r.result?.voice?.file_id;
  if (!id) return `${file.name}: file_id를 못 받았어요`;
  await db().from("daily_cards").update(isImg ? { photo_file_id: id } : { audio_file_id: id }).eq("id", row.id);
  return `✓ ${file.name}`;
}

export async function postPast(c: Card): Promise<string> {
  if (!c.photo_file_id) return `#${c.id} 그림이 아직 안 올라왔어요`;
  if (c.tag === "listening" && !c.audio_file_id) return `#${c.id} 듣기 음원이 아직 안 올라왔어요`;
  const caption = `📝 #기출 · ${c.question ?? ""}\n${KIND_UZ[c.tag ?? ""] ?? ""}\n\n${c.body_uz ?? ""}\n\n✍️ Javobingizni izohlarda yozing! To‘g‘ri javob va tahlil — bugun kechqurun.\n\n📎 ${SRC}${tagLine(c.tag)}${SIGN}`;
  const r = (await tgCall("sendPhoto", { chat_id: CHANNEL, photo: c.photo_file_id, caption: caption.slice(0, 1024) })) as TgRes;
  if (!r.ok) return `기출 실패: ${r.description}`;
  if (c.audio_file_id) await tgCall("sendAudio", { chat_id: CHANNEL, audio: c.audio_file_id, caption: `🎧 ${c.question ?? ""}`, reply_parameters: { message_id: r.result?.message_id, allow_sending_without_reply: true } });
  await db().from("daily_cards").update({ status: "posted", posted_at: new Date().toISOString(), message_id: r.result?.message_id ?? null }).eq("id", c.id);
  return `기출 올림(#${c.id} ${c.question})`;
}

export async function postNextPast(): Promise<string | null> {
  const sb = db();
  const { data: last } = await sb.from("daily_cards").select("posted_at").eq("kind", "past").not("posted_at", "is", null).order("posted_at", { ascending: false }).limit(1).maybeSingle();
  if (last?.posted_at && Date.now() - Date.parse(last.posted_at) < 20 * HOUR) return "기출 오늘 이미 올림";
  const st = (await autoApprove()) ? ["approved", "draft"] : ["approved"];
  const { data, error } = await sb.from("daily_cards").select(CARD_COLS4).eq("kind", "past").in("status", st).not("photo_file_id", "is", null).order("sort").order("id").limit(10);
  if (error || !data?.length) return null; // 준비된 기출이 없으면 null → 팁으로 대신
  const c = (data as unknown as Card[]).find((x) => x.tag !== "listening" || x.audio_file_id);
  if (!c) return null;
  const r = await postPast(c);
  await logEvent(null, "auto", "past", r);
  return r;
}

// 20시: 오늘 올린 기출의 정답·해설을 답장으로
export async function postPastAnswers(): Promise<string[]> {
  const { data, error } = await db().from("daily_cards").select(CARD_COLS4).eq("kind", "past").eq("status", "posted").is("answer_posted_at", null).not("answer", "is", null).order("posted_at").limit(2);
  if (error) return [];
  const out: string[] = [];
  for (const c of (data ?? []) as unknown as Card[]) {
    const r = (await tgCall("sendMessage", {
      chat_id: CHANNEL, text: `✅ #기출 · ${c.question ?? ""} — javob\n\n${c.answer}${SIGN}`, link_preview_options: { is_disabled: true },
      ...(c.message_id ? { reply_parameters: { message_id: c.message_id, allow_sending_without_reply: true } } : {}),
    })) as TgRes;
    if (r.ok) await db().from("daily_cards").update({ answer_posted_at: new Date().toISOString() }).eq("id", c.id);
    out.push(r.ok ? `기출 정답 올림(#${c.id})` : `기출 정답 실패: ${r.description}`);
  }
  return out;
}
