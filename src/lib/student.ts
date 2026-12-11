import "server-only";
import { db } from "./db";
import { DAILY_COLS, kstToday, type DailyLesson } from "./daily";
import { lessonSeconds } from "./lesson";
import type { Person } from "./session";

// 학생 화면 (강의실 · 모의고사 · 오답노트 · 마이페이지) 공통 데이터 — 2026-12-10
// 우즈벡어 문구는 현지인 확인 필요.

export type SLang = "ko" | "uz";
// 원장도 마이페이지 [언어]로 우즈벡어 학생 화면을 볼 수 있음 (원장 기본값 ko)
export const sLang = (me: Person): SLang => (me.lang === "ko" ? "ko" : "uz");

export type Progress = { lesson_id: number; watched_sec: number; finished: boolean; score: number | null; answers: number[] | null; updated_at: string };

export type MyClass = { name: string; status: string; created_at: string; kind: string | null; ends_on: string | null; starts_on: string | null; group_link: string | null };

/** 내 수강 상태: 수강 중이면 그 반, 아니면 가장 최근 신청 */
export async function myClass(tgId: number): Promise<MyClass | null> {
  const { data } = await db().from("enrollments")
    .select("status, created_at, classes(name, kind, ends_on, starts_on, group_link)")
    .eq("tg_id", tgId).not("status", "in", "(dropped,rejected)").order("created_at", { ascending: false });
  type Row = { status: string; created_at: string; classes: { name: string; kind: string | null; ends_on: string | null; starts_on: string | null; group_link: string | null } | null };
  const rows = (data ?? []) as unknown as Row[];
  const r = rows.find((x) => x.status === "active") ?? rows[0];
  if (!r?.classes) return null;
  return { name: r.classes.name, status: r.status, created_at: r.created_at, kind: r.classes.kind, ends_on: r.classes.ends_on, starts_on: r.classes.starts_on, group_link: r.classes.group_link };
}

/** 학생이 볼 수 있는 수업 (올라간 것). 원장은 승인된 것까지 미리 봄. 최신순 */
export async function visibleLessons(owner: boolean): Promise<DailyLesson[]> {
  let q = db().from("daily_lessons").select(DAILY_COLS).order("publish_date", { ascending: false }).limit(300);
  q = owner ? q.in("status", ["posted", "approved"]) : q.eq("status", "posted");
  const { data } = await q;
  return (data ?? []) as DailyLesson[];
}

export async function myProgress(tgId: number): Promise<Map<number, Progress>> {
  const { data } = await db().from("lesson_progress").select("lesson_id, watched_sec, finished, score, answers, updated_at").eq("tg_id", tgId);
  return new Map(((data ?? []) as Progress[]).map((p) => [Number(p.lesson_id), p]));
}

export type LessonState = "done" | "doing" | "new";
/** 한 수업의 진행 상태: 강의 끝까지 + 문제 다 풂 = 완료 */
export function lessonState(d: DailyLesson, p?: Progress) {
  const dur = d.lesson ? lessonSeconds(d.lesson) : 0;
  const watched = !d.lesson || !!p?.finished;
  const solved = !d.questions.length || p?.score != null;
  const pct = !d.lesson ? (solved ? 100 : 0) : p?.finished ? 100 : dur ? Math.min(99, Math.round(((p?.watched_sec ?? 0) / dur) * 100)) : 0;
  const state: LessonState = watched && solved ? "done" : p ? "doing" : "new";
  return { state, pct, dur, score: p?.score ?? null };
}

export const todayKst = () => kstToday();

/** 남은 날 (종강일 기준, 한국 날짜) */
export function daysLeft(endsOn: string | null) {
  if (!endsOn) return null;
  const ms = Date.parse(endsOn + "T00:00:00Z") - Date.parse(kstToday() + "T00:00:00Z");
  return Math.round(ms / 86400_000);
}

/** 몇 주차인지 (시작일 기준, 1~12). 시작 전이면 0 */
export function weekNo(startsOn: string | null) {
  if (!startsOn) return 0;
  const days = Math.floor((Date.parse(kstToday() + "T00:00:00Z") - Date.parse(startsOn + "T00:00:00Z")) / 86400_000);
  return days < 0 ? 0 : Math.min(12, Math.floor(days / 7) + 1);
}

/** 이번 주 월~토 날짜 (한국 날짜) */
export function thisWeek() {
  const t = new Date(kstToday() + "T00:00:00Z");
  const dow = t.getUTCDay() || 7; // 월=1 … 일=7
  return Array.from({ length: 6 }, (_, i) => new Date(t.getTime() + (i + 1 - dow) * 86400_000).toISOString().slice(0, 10));
}

export const fmtMin = (sec: number) => `${Math.max(1, Math.round(sec / 60))}`;

// 공통 문구
export const S = {
  ko: {
    tabs: { class: "강의실", test: "시험", review: "복습", my: "내 정보" },
    skip: "본문 바로가기", admin: "관리",
    kind: { lesson: "강의", live: "문제풀이", test: "주간 평가" },
    state: { done: "완료", doing: "학습 중", new: "새 수업" },
    min: "분", score: "점수", words: "단어", questions: "문제",
  },
  uz: {
    tabs: { class: "Dars xonasi", test: "Test", review: "Takrorlash", my: "Profil" },
    skip: "Asosiy qismga o‘tish", admin: "Boshqaruv",
    kind: { lesson: "Dars", live: "Masala yechish", test: "Haftalik test" },
    state: { done: "Tugatildi", doing: "Davom etmoqda", new: "Yangi dars" },
    min: "daq", score: "Ball", words: "so‘z", questions: "savol",
  },
} as const;

/** 필터 묶음: 강의(영역별 수업) · 문제풀이(한국인 강사) · 주간 평가 */
export const group = (kind: string) => (kind === "live" ? "live" : kind === "test" ? "test" : "lesson");
