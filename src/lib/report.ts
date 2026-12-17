import "server-only";
import { db } from "./db";
import { kstToday, type Question } from "./daily";

// 관리자 학습 기록 (2026-12-17) — 학생 상세·문항 분석·이탈 주의·성적표가 같이 씀. 새 표 없음:
// lesson_progress.answers(고른 번호 배열)와 daily_lessons.questions(정답)를 맞춰 계산.

export type Prog = { tg_id: number; lesson_id: number; watched_sec: number; finished: boolean; score: number | null; answers: number[] | null; updated_at: string };
export type LessonLite = { id: number; publish_date: string; kind: string; title_ko: string; status: string; questions: Question[] };

const DAY = 86400_000;
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
/** 그 주 월요일 */
export const mondayOf = (d: string) => addDays(d, 1 - (new Date(d + "T00:00:00Z").getUTCDay() || 7));
export const md = (d: string | null | undefined) => (d ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : "—");
const WD = ["일", "월", "화", "수", "목", "금", "토"];
export const dayKo = (d: string) => `${md(d)} (${WD[new Date(`${d}T00:00:00Z`).getUTCDay()]})`;

/** 학생이 이미 받은 수업 = 올림(posted) + 오늘까지 */
export async function postedLessons(from?: string) {
  let q = db().from("daily_lessons").select("id,publish_date,kind,title_ko,status,questions").eq("status", "posted").lte("publish_date", kstToday()).order("publish_date");
  if (from) q = q.gte("publish_date", from);
  const { data } = await q;
  return (data ?? []) as LessonLite[];
}

export async function progressOf(tgIds: number[], lessonIds?: number[]) {
  if (!tgIds.length) return [] as Prog[];
  let q = db().from("lesson_progress").select("tg_id,lesson_id,watched_sec,finished,score,answers,updated_at").in("tg_id", tgIds);
  if (lessonIds) q = q.in("lesson_id", lessonIds.length ? lessonIds : [-1]);
  const { data } = await q;
  return (data ?? []) as Prog[];
}

/** 문제를 풀었나 (점수 저장됨) */
export const solved = (p?: Prog) => !!p && p.score != null;
/** 맞힌 비율 0~100 */
export const pct = (p: Prog, l: LessonLite) => (l.questions.length ? Math.round(((p.score ?? 0) / l.questions.length) * 100) : 0);

export type Risk = { tg_id: number; missed: number; lastAt: string | null; days: number | null };

/** 이탈 주의: 최근 7일에 올라간 수업 중 (수강 확정 뒤 것만) 손도 안 댄 수업이 2개 이상, 또는 마지막 학습이 4일 넘음 */
export async function dropRisks(active: { tg_id: number; since: string }[]) {
  if (!active.length) return [] as Risk[];
  const today = kstToday();
  const recent = await postedLessons(addDays(today, -7));
  const ids = [...new Set(active.map((a) => a.tg_id))];
  const prog = await progressOf(ids);
  const out: Risk[] = [];
  for (const id of ids) {
    const since = active.filter((a) => a.tg_id === id).map((a) => a.since).sort()[0];
    const mine = prog.filter((p) => p.tg_id === id);
    const due = recent.filter((l) => l.publish_date >= since);
    const missed = due.filter((l) => !mine.some((p) => p.lesson_id === l.id && (p.watched_sec > 0 || solved(p)))).length;
    const lastAt = mine.map((p) => p.updated_at).sort().pop() ?? null;
    const days = lastAt ? Math.floor((Date.now() - Date.parse(lastAt)) / DAY) : null;
    const quietDays = days ?? Math.floor((Date.now() - Date.parse(since + "T10:00:00Z")) / DAY);
    if (due.length && (missed >= 2 || quietDays >= 4)) out.push({ tg_id: id, missed, lastAt, days });
  }
  return out.sort((a, b) => b.missed - a.missed);
}
