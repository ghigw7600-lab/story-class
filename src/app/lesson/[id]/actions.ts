"use server";
import { requireMe } from "@/lib/session";
import { getDaily, saveProgress } from "@/lib/daily";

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
