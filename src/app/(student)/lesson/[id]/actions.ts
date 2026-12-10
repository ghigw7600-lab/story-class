"use server";
import { requireMe } from "@/lib/session";
import { getDaily, saveProgress } from "@/lib/daily";
import { db } from "@/lib/db";

// 학생이 문제 10개를 다 풀면 점수 저장 (오답노트·주간 성적표는 2차에서 이 기록을 씀)
export async function saveScore(lessonId: number, answers: number[]) {
  const me = await requireMe();
  const d = await getDaily(lessonId);
  if (!d) return { ok: false };
  const picks = answers.slice(0, d.questions.length).map((n) => (Number.isInteger(n) ? n : -1));
  const score = d.questions.reduce((s, q, i) => s + (picks[i] === q.answer ? 1 : 0), 0);
  await saveProgress(me.tg_id, lessonId, { score, answers: picks });
  return { ok: true, score };
}

export async function markWatched(lessonId: number) {
  const me = await requireMe();
  await saveProgress(me.tg_id, lessonId, { finished: true });
}

// 들은 위치(초): 더 멀리 들었을 때만 늘림
export async function saveWatch(lessonId: number, sec: number) {
  const me = await requireMe();
  const s = Math.max(0, Math.min(3 * 3600, Math.round(Number(sec) || 0)));
  const { data } = await db().from("lesson_progress").select("watched_sec").eq("tg_id", me.tg_id).eq("lesson_id", lessonId).maybeSingle();
  if (data && data.watched_sec >= s) return;
  await saveProgress(me.tg_id, lessonId, { watched_sec: s });
}
