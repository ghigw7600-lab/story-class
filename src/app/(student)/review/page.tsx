import Link from "next/link";
import type { Metadata } from "next";
import { requireMe } from "@/lib/session";
import { isActiveStudent, KIND_KO, KIND_UZ } from "@/lib/daily";
import { myProgress, visibleLessons, sLang } from "@/lib/student";
import QText from "@/components/QText";

// 복습 (2026-12-11 개편) — 탭 2개: 틀린 문제(lesson_progress.answers에서 자동) · 단어(매일 5개 모음, 옛 /words)
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Story TOPIK" };

const T = {
  ko: {
    h: "복습", tabs: { wrong: "틀린 문제", words: "단어" },
    wrongSub: "매일 푼 문제 중 틀린 것만 모았어요. 정답과 이유를 읽고 수업에서 다시 풀어 보세요.",
    wordsSub: (n: number) => `지금까지 배운 단어 ${n}개`,
    emptyH: "복습할 틀린 문제가 없어요", emptyP: "매일 수업의 문제를 풀면 틀린 문제가 여기에 자동으로 모여요.",
    noWords: "아직 배운 단어가 없어요.", lock: "수강 등록 후 열려요.", go: "강의실로",
    mine: "내 답", right: "정답", again: "이 수업에서 다시 풀기",
  },
  uz: {
    h: "Takrorlash", tabs: { wrong: "Xato savollar", words: "So‘zlar" },
    wrongSub: "Har kungi savollardan xato qilinganlari shu yerda. To‘g‘ri javob va izohini o‘qib, darsda qayta yeching.",
    wordsSub: (n: number) => `Hozirgacha o‘rganilgan ${n} ta so‘z`,
    emptyH: "Takrorlash uchun xato savol yo‘q", emptyP: "Har kungi dars savollarini yechsangiz, xatolar shu yerga avtomatik yig‘iladi.",
    noWords: "Hali so‘z yo‘q.", lock: "Kursga yozilgandan keyin ochiladi.", go: "Dars xonasiga",
    mine: "Sizning javob", right: "To‘g‘ri javob", again: "Shu darsda qayta yechish",
  },
};

export default async function Review({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await requireMe();
  const owner = me.role === "owner";
  const L = sLang(me);
  const t = T[L];
  const tab = (await searchParams).tab === "words" ? "words" : "wrong";

  const tabs = (
    <nav className="seg" aria-label={t.h}>
      {(["wrong", "words"] as const).map((k) => (
        <Link key={k} href={k === "wrong" ? "/review" : "/review?tab=words"} aria-current={tab === k ? "page" : undefined} scroll={false}>{t.tabs[k]}</Link>
      ))}
    </nav>
  );

  if (tab === "words") {
    const active = owner || (await isActiveStudent(me.tg_id));
    const lessons = active ? (await visibleLessons(owner)).filter((d) => d.words.length) : [];
    const n = lessons.reduce((a, d) => a + d.words.length, 0);
    return (
      <>
        <div className="pg-h"><h1>{t.h}</h1>{tabs}</div>
        {!n ? (
          <div className="panel empty"><p>{active ? t.noWords : t.lock}</p><Link className="st-btn" href="/class">{t.go}</Link></div>
        ) : (
          <>
            <p className="pg-note">{t.wordsSub(n)}</p>
            <div className="panel">
              {lessons.map((d) => (
                <section key={d.id} aria-label={d.publish_date}>
                  <p className="wd-date">{d.publish_date} · <span lang="ko">{d.title_ko}</span></p>
                  <dl className="wd">
                    {d.words.map((w) => (
                      <div key={w.ko}>
                        <dt lang="ko">{w.ko}</dt>
                        <dd>{w.uz}{w.ex_ko ? <span className="ex" lang="ko">{w.ex_ko}</span> : null}{w.ex_uz && L === "uz" ? <span className="ex">{w.ex_uz}</span> : null}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
          </>
        )}
      </>
    );
  }

  const prog = await myProgress(me.tg_id);
  const lessons = (await visibleLessons(owner)).filter((d) => (prog.get(d.id)?.answers ?? []).length);
  const wrong = lessons.flatMap((d) => {
    const a = prog.get(d.id)?.answers ?? [];
    return d.questions.map((q, i) => ({ d, q, i, pick: a[i] })).filter((x) => x.pick != null && x.pick >= 0 && x.pick !== x.q.answer);
  });

  return (
    <>
      <div className="pg-h"><h1>{t.h}</h1>{tabs}</div>
      {!wrong.length ? (
        <div className="panel empty">
          <h2>{t.emptyH}</h2><p>{t.emptyP}</p>
          <Link className="st-btn" href="/class">{t.go}</Link>
        </div>
      ) : (
        <>
          <p className="pg-note">{t.wrongSub}</p>
          <ul className="wr">
            {wrong.map(({ d, q, i, pick }) => (
              <li key={`${d.id}-${i}`} className="panel">
                <p className="from">{d.publish_date} · {L === "ko" ? KIND_KO[d.kind] : KIND_UZ[d.kind]} · {i + 1}</p>
                <p className="q" lang="ko"><QText text={q.q} /></p>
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
