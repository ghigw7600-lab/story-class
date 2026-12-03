import "server-only";
import { db } from "./db";
import { tgCall } from "./tg";
import type { ClassRow, ClassStatus } from "./types";

// 반 관리 (2026-12-03, 대표 "추천대로"): 반 상태 6개 · 경고 · 상태 바꾸면 일어나는 일 · 학생에게 가는 봇 문구
// 우즈벡어 문구는 현지인 확인 필요.

export const STATUS_KO: Record<ClassStatus, string> = {
  draft: "준비", waitlist: "대기 모집", open: "신청 받는 중", running: "수업 중", closed: "끝남", cancelled: "폐강",
};
export const STATUS_HINT: Record<ClassStatus, string> = {
  draft: "학생에게 안 보여요",
  waitlist: "학생 화면엔 안 보이고, 봇 [수업]은 대기 명단으로 보내요",
  open: "학생 화면·목요일 모집 글에 나와요",
  running: "신청은 닫히고 수업 중인 학생만 봐요",
  closed: "끝난 반 — 기록만 남아요",
  cancelled: "열기 전에 취소한 반",
};
export const STEPS: ClassStatus[] = ["draft", "waitlist", "open", "running", "closed"];

// 지금 상태에서 갈 수 있는 곳 — 첫 번째가 '다음 단계' (꼭 누를 버튼 1개)
export const NEXT: Record<ClassStatus, ClassStatus[]> = {
  draft: ["waitlist", "open", "cancelled"],
  waitlist: ["open", "draft", "cancelled"],
  open: ["running", "waitlist", "cancelled"],
  running: ["closed", "open"],
  closed: ["running"],
  cancelled: ["draft"],
};
export const NEXT_LABEL: Partial<Record<ClassStatus, string>> = {
  waitlist: "대기 모집 시작", open: "신청 열기", running: "신청 마감 · 수업 시작", closed: "수업 끝내기",
  draft: "준비로 되돌리기", cancelled: "폐강",
};

export const TRACK_KO = { culture: "한국 문화·회화", topik: "TOPIK 준비" } as const;
export const LEVEL_KO = (n: number | null) => (n ? `TOPIK ${n}급 이상` : "급수 제한 없음");

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

// 손볼 곳 (목록·홈에 경고로)
export function warnings(c: ClassRow, students: number, today: string): string[] {
  if (c.status === "closed" || c.status === "cancelled") return [];
  const w: string[] = [];
  if (!c.teacher_tg) w.push("강사 없음");
  if (!c.zoom_url) w.push("Zoom 없음");
  if (!c.days.length || !c.start_time) w.push("요일·시간 없음");
  if (c.status === "open" && c.enroll_end && c.enroll_end < today) w.push("신청 마감일 지남");
  if ((c.status === "open" || c.status === "waitlist") && c.starts_on && c.min_students && students < c.min_students) {
    const d = days(today, c.starts_on);
    if (d <= 7) w.push(d < 0 ? `개강일 지남 · 최소 ${c.min_students}명 미달` : `개강 ${d}일 전 · 최소 ${c.min_students}명 미달(${students}명)`);
  }
  return w;
}

// 이 반에 맞는 관심 학생 (대기 명단) — 문화반이면 문화·둘 다·모름, TOPIK반이면 TOPIK·둘 다·모름
export async function matchingLeads(c: Pick<ClassRow, "track">) {
  const { data } = await db().from("bot_users").select("tg_id,want,lead_stage").not("waitlist_at", "is", null).in("lead_stage", ["new", "contacted"]);
  return (data ?? []).filter((u) => !u.want || u.want === "both" || u.want === c.track) as { tg_id: number }[];
}

// ───────── 학생에게 가는 봇 문구 ─────────
export const MSG_OPEN = (c: ClassRow) =>
  `🔔 Qabul ochildi! · Запись открыта!\n\n${c.kind === "free" ? "🎁 BEPUL · " : ""}${c.name}\n\nJoylar cheklangan — hoziroq yoziling 👇\nМест мало — запишитесь сейчас 👇`;
export const MSG_CANCEL = (c: ClassRow) =>
  `ℹ️ ${c.name}\n\nAfsuski, bu guruh hozircha ochilmaydi. Sizni navbatda qoldirdik — yangi guruh ochilganda shu botda birinchi bo‘lib xabar beramiz 🙏\n\nК сожалению, эта группа пока не откроется. Вы остаётесь в списке ожидания — сообщим первыми о новой группе.`;
export const MSG_APPROVED = (name: string) =>
  `✅ Arizangiz tasdiqlandi! · Заявка подтверждена!\n${name}\n\nDars vaqtida "Darsga kirish" tugmasini bosing.\nВо время урока нажмите «Войти на урок».`;

export const REJECT_REASONS = {
  level: {
    ko: "급수가 아직 낮아요 → 채널 기초 자료 안내",
    uz: "Assalomu alaykum! Arizangiz uchun rahmat 🙏\n\nBu guruh TOPIK 2-daraja va undan yuqori o‘quvchilar uchun. Hozircha kanalimizdagi bepul mashqlar bilan tayyorlaning — darajangiz oshganda yana yozing! 💪\n\n👉 @storytopik",
  },
  topik: {
    ko: "TOPIK 준비만 원해요 → 자료실·기출 + TOPIK반 대기",
    uz: "Assalomu alaykum! Arizangiz uchun rahmat 🙏\n\nBu guruh TOPIK tayyorgarlik emas — Koreyadagi hayot, madaniyat va jonli koreys tili darsi.\n\nTOPIK uchun botdagi 📚 Materiallar bo‘limi va kanaldagi testlardan foydalaning. TOPIK guruhi ochilganda sizga birinchi bo‘lib xabar beramiz 🔔",
  },
  notyet: {
    ko: "아직 수업 전이에요 → 대기 명단으로",
    uz: "Assalomu alaykum! Arizangiz uchun rahmat 🙏\n\nHozircha darslar boshlanmagan. Sizni navbatga yozdik — qabul ochilganda shu botda xabar beramiz 🔔",
  },
} as const;
export type RejectReason = keyof typeof REJECT_REASONS | "custom";

// 여러 명에게 보내기 (텔레그램: 초당 30개 이하) — 보낸 수 돌려줌
export async function sendMany(ids: number[], text: string, keyboard?: unknown): Promise<number> {
  let ok = 0;
  for (const id of ids) {
    const r = (await tgCall("sendMessage", { chat_id: id, text, ...(keyboard ? { reply_markup: keyboard } : {}) })) as { ok: boolean };
    if (r.ok) ok++;
    await new Promise((res) => setTimeout(res, 60));
  }
  return ok;
}

// 반에 넣기 전에 people 줄이 있어야 함 (봇만 쓰고 미니앱을 안 연 학생)
export async function ensurePerson(tgId: number) {
  const { data } = await db().from("people").select("tg_id").eq("tg_id", tgId).maybeSingle();
  if (data) return;
  const { data: u } = await db().from("bot_users").select("first_name,username").eq("tg_id", tgId).maybeSingle();
  await db().from("people").insert({ tg_id: tgId, tg_name: u?.first_name ?? null, tg_username: u?.username ?? null });
}

// 반마다 인원: 수강 중 · 승인/입금 대기
export async function classCounts() {
  const { data } = await db().from("enrollments").select("class_id,status").in("status", ["applied", "proof", "active"]);
  const m = new Map<string, { active: number; pending: number }>();
  for (const r of data ?? []) {
    const v = m.get(r.class_id) ?? { active: 0, pending: 0 };
    if (r.status === "active") v.active++; else v.pending++;
    m.set(r.class_id, v);
  }
  return (id: string) => m.get(id) ?? { active: 0, pending: 0 };
}
