import Link from "next/link";
import type { Metadata } from "next";
import { requireMe } from "@/lib/session";
import { db } from "@/lib/db";
import { KIND_KO, KIND_UZ, type DailyLesson } from "@/lib/daily";
import { myProgress, sLang } from "@/lib/student";

// 오답노트 (2026-12-10) — 매일 문제 10개에서 틀린 것을 자동으로 모음 (lesson_progress.answers)
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Story TOPIK" };

const T = {
  ko: {
    h: "오답노트", sub: "매일 푼 문제 중 틀린 것만 모았어요. 정답과 이유를 다시 읽고, 수업에서 다시 풀어 보세요.",
    count: (n: number) => `틀린 문제 ${n}개`,
    emptyH: "복습할 틀린 문제가 없어요", emptyP: "매일 수업의 문제를 풀면 틀린 문제가 여기에 자동으로 모여요.", go: "강의실로",
    mine: "내 답", right: "정답", again: "이 수업에서 다시 풀기",
  },
  uz: {
    h: "Xatolar daftari", sub: "Har kungi savollardan xato qilinganlari shu yerda. To‘g‘ri javob va izohini o‘qib, darsda qayta yeching.",
    count: (n: number) => `${n} ta xato savol`,
    emptyH: "Takrorlash uchun xato savol yo‘q", emptyP: "Har kungi dars savollarini yechsangiz, xatolar shu yerga avtomatik yig‘iladi.", go: "Dars xonasiga",
    mine: "Sizning javob", right: "To‘g‘ri javob", again: "Shu darsda qayta yechish",
  },
};

export default async function Review() {
  const me = await requireMe();
  const L = sLang(me);
  const t = T[L];
  const prog = await myProgress(me.tg_id);
  const ids = [...prog.values()].filter((p) => Array.isArray(p.answers) && p.answers.length).map((p) => p.lesson_id);
  const { data } = ids.length
    ? await db().from("daily_lessons").select("id, publish_date, kind, title_ko, questions").in("id", ids).order("publish_date", { ascending: false })
    : { data: [] };
  const lessons = (data ?? []) as Pick<DailyLesson, "id" | "publish_date" | "kind" | "title_ko" | "questions">[];
  const wrong = lessons.flatMap((d) => {
    const a = prog.get(d.id)?.answers ?? [];
    return d.questions.map((q, i) => ({ d, q, i, pick: a[i] })).filter((x) => x.pick != null && x.pick !== x.q.answer);
  });

  return (
    <>
      <div className="pg-h"><h1>{t.h}</h1><p>{t.sub}</p></div>
      {!wrong.length ? (
        <div className="panel empty">
          <h3>{t.emptyH}</h3><p>{t.emptyP}</p>
          <Link className="st-btn" href="/class">{t.go}</Link>
        </div>
      ) : (
        <>
          <p className="pg-note">{t.count(wrong.length)}</p>
          <ul className="wr">
            {wrong.map(({ d, q, i, pick }) => (
              <li key={`${d.id}-${i}`} className="panel">
                <p className="from">{d.publish_date} · {L === "ko" ? KIND_KO[d.kind] : KIND_UZ[d.kind]} · {i + 1}</p>
                <p className="q" lang="ko">{q.q}</p>
                <ol>
                  {q.choices.map((c, k) => (k === q.answer || k === pick) ? (
                    <li key={k} className={k === q.answer ? "ok" : "no"}>
                      <span lang="ko">{k + 1}. {c}</span><em>{k === q.answer ? t.right : t.mine}</em>
                    </li>
                  ) : null)}
                </ol>
                {(L === "ko" ? q.why_ko || q.why_uz : q.why_uz || q.why_ko) ? <p className="why">{L === "ko" ? q.why_ko || q.why_uz : q.why_uz || q.why_ko}</p> : null}
                <Link className="again" href={`/lesson/${d.id}#q`}>{t.again}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
