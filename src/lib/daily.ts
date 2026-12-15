import "server-only";
import { db, logEvent } from "./db";
import { tgCall } from "./tg";
import { BOT_USERNAME } from "./env";
import type { Lesson } from "./lesson";
import { directContact } from "./questions";

// 매일 수업 묶음 (2026-12-10) — 강의 + 문제 10 + 단어 5
// 흐름: 전 주 금요일에 한 주치를 만들어 [관리 → 📘 수업]에서 원장 검수(승인) → 그날 19:00 KST 자동 업로드
//  받는 곳 = 수강 중(active) 학생 봇 1:1방 + 반별 비공개 그룹(classes.group_chat_id). 메인 그룹·채널엔 안 올림.
// 우즈벡어 문구는 현지인 확인 필요.

export type Question = { q: string; choices: string[]; answer: number; why_uz?: string; why_ko?: string; guide?: string; // guide = TOPIK 지시문 (12-15)
  audio?: string; script?: { who: string; say: string }[] }; // audio·script = 듣기 문제 (2026-12-11)
export type WordItem = { ko: string; uz: string; ex_ko?: string; ex_uz?: string };
export type DailyLesson = {
  id: number; publish_date: string; kind: string; title_ko: string; title_uz: string | null;
  lesson: Lesson | null; questions: Question[]; words: WordItem[];
  status: "draft" | "approved" | "posted" | "skipped"; reviewed_at: string | null; posted_at: string | null; post_note: string | null;
};
export const DAILY_COLS = "id, publish_date, kind, title_ko, title_uz, lesson, questions, words, status, reviewed_at, posted_at, post_note";

export const KIND_KO: Record<string, string> = { grammar: "문법", listening: "듣기", particles: "조사·어휘", reading: "읽기", writing: "쓰기", test: "주간 평가", live: "한국인 강사 문제풀이" };
export const KIND_UZ: Record<string, string> = { grammar: "Grammatika", listening: "Tinglash", particles: "Qo‘shimchalar va so‘zlar", reading: "O‘qish", writing: "Yozish", test: "Haftalik test", live: "Koreys o‘qituvchi bilan tahlil" };
// 요일별 기본 영역 (일=0)
export const KIND_BY_DAY = ["", "grammar", "listening", "particles", "reading", "writing", "test"];

/** 한국 날짜 YYYY-MM-DD */
export const kstToday = (d = new Date()) => new Date(d.getTime() + 9 * 3600_000).toISOString().slice(0, 10);

export async function getDaily(id: number) {
  const { data } = await db().from("daily_lessons").select(DAILY_COLS).eq("id", id).maybeSingle();
  return (data as DailyLesson | null) ?? null;
}

/** 수강 중인 학생인가 (반 하나라도 active) */
export async function isActiveStudent(tgId: number) {
  const { count } = await db().from("enrollments").select("id", { count: "exact", head: true }).eq("tg_id", tgId).eq("status", "active");
  return (count ?? 0) > 0;
}

function postText(d: DailyLesson) {
  const words = d.words.slice(0, 5).map((w) => `• ${w.ko} — ${w.uz}`).join("\n");
  return [
    `📘 Bugungi dars · ${KIND_UZ[d.kind] ?? ""}`,
    d.title_uz ? `${d.title_ko}\n${d.title_uz}` : d.title_ko,
    "",
    `${d.lesson ? "🎧 Doska darsi · " : ""}📝 ${d.questions.length} ta savol · 📚 ${d.words.length} ta so‘z`,
    ...(words ? ["", "📚 Bugungi so‘zlar:", words] : []),
    "",
    "❓ Tushunmagan joyingiz bo‘lsa — guruhda so‘rang yoki direktorga shaxsan yozing.",
  ].join("\n").slice(0, 4000);
}

/** 오늘 승인된 수업을 올림. 이미 올렸으면 아무것도 안 함. 결과 한 줄 목록. */
export async function postDaily(origin: string, date = kstToday()): Promise<string[]> {
  const sb = db();
  const { data } = await sb.from("daily_lessons").select(DAILY_COLS).eq("publish_date", date).maybeSingle();
  const d = data as DailyLesson | null;
  if (!d) return [`${date}: 오늘 수업이 없어요`];
  if (d.status === "posted" || d.status === "skipped") return [`${date}: 이미 ${d.status === "posted" ? "올림" : "건너뜀"}`];
  if (d.status !== "approved") return [`${date}: 원장 검수(승인) 전이라 안 올렸어요`];

  // 다른 실행과 겹치지 않게 먼저 '올림'으로 바꿈
  const { data: lock } = await sb.from("daily_lessons").update({ status: "posted", posted_at: new Date().toISOString() }).eq("id", d.id).eq("status", "approved").select("id").maybeSingle();
  if (!lock) return [`${date}: 다른 실행이 이미 올리는 중`];

  const text = postText(d);
  const open = `${origin}/app?to=/lesson/${d.id}`;
  const bot = BOT_USERNAME || "storykorean_bot";
  // 1:1방은 미니앱 버튼, 그룹은 미니앱 버튼을 못 달아서 봇으로 가는 링크
  const me = await directContact();
  const dm = me ? [[{ text: "👤 Direktorga yozish", url: `https://t.me/${me}` }]] : [];
  const kbPrivate = { inline_keyboard: [[{ text: "▶️ Darsni boshlash", web_app: { url: open } }], ...dm] };
  const kbGroup = { inline_keyboard: [[{ text: "▶️ Darsni boshlash", url: `https://t.me/${bot}?start=lesson_${d.id}` }], ...dm] };

  const { data: en } = await sb.from("enrollments").select("tg_id").eq("status", "active");
  const students = [...new Set((en ?? []).map((r) => Number(r.tg_id)))];
  const { data: groups } = await sb.from("classes").select("group_chat_id").in("status", ["open", "running"]).not("group_chat_id", "is", null);
  let ok = 0, fail = 0, gOk = 0;
  for (const id of students) {
    const r = (await tgCall("sendMessage", { chat_id: id, text, reply_markup: kbPrivate })) as { ok: boolean };
    if (r.ok) ok++; else fail++;
    await new Promise((res) => setTimeout(res, 40)); // 텔레그램 초당 제한
  }
  for (const g of groups ?? []) {
    const r = (await tgCall("sendMessage", { chat_id: g.group_chat_id, text, reply_markup: kbGroup })) as { ok: boolean };
    if (r.ok) gOk++;
  }
  const note = `학생 ${ok}명${fail ? ` (실패 ${fail})` : ""} · 반 그룹 ${gOk}곳`;
  await sb.from("daily_lessons").update({ post_note: note }).eq("id", d.id);
  await logEvent(null, "daily", String(d.id), `${date} 수업 올림 — ${note}`);
  return [`${date}: 올림 — ${note}`];
}

/** 학생이 문제를 다 풀면 점수 저장 */
export async function saveProgress(tgId: number, lessonId: number, patch: { watched_sec?: number; finished?: boolean; score?: number; answers?: number[] }) {
  await db().from("lesson_progress").upsert({ tg_id: tgId, lesson_id: lessonId, ...patch, updated_at: new Date().toISOString() }, { onConflict: "tg_id,lesson_id" });
}
