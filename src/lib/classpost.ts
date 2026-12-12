import "server-only";
import { db } from "./db";
import { BOT_USERNAME } from "./env";
import { CHANNEL, SIGN } from "./channel";
import { sendPhoto } from "./cards";
import { renderAnnounce } from "./announce";
import { getSetting, setSetting } from "./settings";
import { tgCall } from "./tg";
import { CLASS_COLS, type ClassRow } from "./types";

// 반 신청 열림 → 채널 글 자동 (2026-12-03, 대표 "공지 → 일부 다시 → 마감 전 또")
//  ① [신청 열기] 때 '채널에도 올리기'를 켜면: 카드 "QABUL OCHILDI" + 반 정보 + [Guruhga yozilish]
//  ② 신청 마감 2일 전 20시(evening cron): ①에 답장으로 "Joylar qolmoqda" + 남은 자리
// 우즈벡어는 현지인 확인 필요.

const UZ_DAYS = ["", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"];
const UZ_MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
export const uzD = (d: string) => { const [, m, day] = d.split("-").map(Number); return `${day}-${UZ_MONTHS[m - 1]}`; };
const today = (plus = 0) => new Date(Date.now() + 5 * 3600_000 + plus * 86400_000).toISOString().slice(0, 10);

type C = Pick<ClassRow, "id" | "name" | "kind" | "intro_uz" | "min_level" | "days" | "start_time" | "starts_on" | "fee" | "fee_note" | "enroll_end" | "capacity">;

// 반 한 개 소개 (목요일 모집 글과 같은 모양)
export function classLines(c: C, left: number): string {
  return [
    `🟡 ${c.kind === "free" ? "🎁 BEPUL · " : ""}${c.name}`,
    c.intro_uz ?? "",
    c.min_level ? `👤 TOPIK ${c.min_level}-daraja va undan yuqori` : "",
    c.days?.length ? `📅 ${c.days.map((d) => UZ_DAYS[d]).join(" • ")}${c.start_time ? ` → ${String(c.start_time).slice(0, 5)} (Toshkent vaqti)` : ""}` : "",
    c.starts_on ? `🚀 Boshlanishi: ${uzD(c.starts_on)}` : "",
    c.kind !== "free" && c.fee ? `💳 To‘lov: ${Number(c.fee).toLocaleString("ru-RU")}${c.fee_note ? ` ${c.fee_note}` : ""}` : "",
    c.enroll_end ? `⏳ Yozilish: ${uzD(c.enroll_end)} gacha` : "",
    `👥 Bo‘sh joy: ${left} ta`,
  ].filter(Boolean).join("\n");
}

export async function seatsLeft(c: Pick<ClassRow, "id" | "capacity">) {
  const { count } = await db().from("enrollments").select("id", { count: "exact", head: true }).eq("class_id", c.id).in("status", ["applied", "proof", "active"]);
  return Math.max(0, (c.capacity ?? 15) - (count ?? 0));
}

const joinBtn = (text = "📝 Guruhga yozilish") =>
  BOT_USERNAME ? { inline_keyboard: [[{ text, url: `https://t.me/${BOT_USERNAME}?start=classes` }]] } : null;

// ① 신청 열림 카드
export async function postClassOpen(c: C): Promise<string> {
  const left = await seatsLeft(c);
  // 무료 문화반 = Zoom 실시간 · 유료반 = 매일 19시 AI 강의 (2026-12-10 전환)
  const how = c.kind === "free" ? "Zoom orqali" : "Har kuni 19:00 da onlayn";
  const sub = c.starts_on ? `Boshlanishi: ${uzD(c.starts_on)} · ${how}` : `${how} · Koreyadagi jamoa bilan`;
  const png = await renderAnnounce({ badge: c.kind === "free" ? "BEPUL" : "ONLAYN GURUH", title: "Qabul\nochildi!", sub });
  const text = `📢 QABUL OCHILDI!\n\n${classLines(c, left)}\n\n🖥 ${c.kind === "free" ? "Darslar Zoom orqali, Koreyadagi jamoa bilan." : "Har kuni soat 19:00 da (Koreya vaqti) onlayn dars: AI doska darsi, savollar va so‘zlar."}\n📝 Ro‘yxatdan o‘tish — botimizda, 1 daqiqa 👇${SIGN}`;
  const r = await sendPhoto(png, text.slice(0, 1024), joinBtn());
  if (!r.ok || !r.result?.message_id) return `채널 글 실패: ${r.description ?? ""}`;
  await setSetting(`class_post:${c.id}`, String(r.result.message_id));
  return "채널에 '신청 열림' 글 올림";
}

// ② 마감 임박 (evening cron) — 마감 1~2일 전, 반마다 한 번
export async function postClassDeadlines(): Promise<string[]> {
  const { data } = await db().from("classes").select(CLASS_COLS).eq("status", "open").gte("enroll_end", today(1)).lte("enroll_end", today(2));
  const out: string[] = [];
  for (const c of (data ?? []) as ClassRow[]) {
    if (await getSetting(`class_remind:${c.id}`)) continue;
    const left = await seatsLeft(c);
    if (left <= 0) { await setSetting(`class_remind:${c.id}`, "full"); continue; }
    const reply = Number(await getSetting(`class_post:${c.id}`)) || undefined;
    const days = c.enroll_end === today(1) ? "ertaga" : "2 kundan keyin";
    const text = `⏳ Yozilish ${days} yopiladi!\n\n${c.kind === "free" ? "🎁 BEPUL · " : ""}${c.name}\n👥 Faqat ${left} ta joy qoldi\n${c.starts_on ? `🚀 Boshlanishi: ${uzD(c.starts_on)}\n` : ""}\nUlgurib qoling — ro‘yxatdan o‘tish 1 daqiqa 👇${SIGN}`;
    const kb = joinBtn("📝 Hoziroq yozilish");
    const r = (await tgCall("sendMessage", {
      chat_id: CHANNEL, text, link_preview_options: { is_disabled: true }, ...(kb ? { reply_markup: kb } : {}),
      ...(reply ? { reply_parameters: { message_id: reply, allow_sending_without_reply: true } } : {}),
    })) as { ok: boolean; description?: string };
    if (!r.ok) { out.push(`마감 임박 글 실패(${c.name}): ${r.description}`); continue; }
    await setSetting(`class_remind:${c.id}`, today());
    out.push(`마감 임박 글 올림(${c.name}, 남은 자리 ${left})`);
  }
  return out;
}
