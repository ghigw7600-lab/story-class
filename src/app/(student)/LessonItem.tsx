import Link from "next/link";
import { KIND_KO, KIND_UZ, type DailyLesson } from "@/lib/daily";
import { lessonState, fmtMin, S, type Progress, type SLang } from "@/lib/student";

// 수업 카드 한 장 (강의실 놓친 수업 · 시험의 주간 평가). 카드 전체가 링크. 잠김이면 링크 없음.
export default function LessonItem({ d, p, L, locked }: { d: DailyLesson; p?: Progress; L: SLang; locked?: boolean }) {
  const t = S[L];
  const { state, pct, dur, score } = lessonState(d, p);
  const kind = L === "ko" ? KIND_KO[d.kind] : KIND_UZ[d.kind];
  const body = (
    <>
      <div className="hd"><span>{d.publish_date} · {kind}</span>{locked ? null : <span className={`tag ${state}`}>{t.state[state]}</span>}</div>
      <h3 lang="ko">{d.title_ko}</h3>
      {d.title_uz && L === "uz" ? <p className="uz">{d.title_uz}</p> : null}
      {locked ? null : <div className="bar thin" role="presentation"><i style={{ width: `${pct}%` }} /></div>}
      <div className="meta">
        <span>{dur ? `${fmtMin(dur)}${t.min} · ` : ""}{d.questions.length} {t.questions} · {d.words.length} {t.words}</span>
        {!locked && score != null ? <span>{t.score} {score}/{d.questions.length}</span> : null}
      </div>
    </>
  );
  if (locked) return <li><div className="it lock">{body}</div></li>;
  return <li><Link className="it" href={`/lesson/${d.id}`}>{body}</Link></li>;
}
