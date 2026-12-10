import Link from "next/link";
import type { Metadata } from "next";
import { requireMe } from "@/lib/session";
import { isActiveStudent } from "@/lib/daily";
import { visibleLessons, sLang } from "@/lib/student";

// 단어장 (2026-12-10) — 매일 수업의 단어 5개를 날짜별로 모음
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Story TOPIK" };

const T = {
  ko: { h: "단어장", sub: (n: number) => `지금까지 배운 단어 ${n}개`, none: "아직 배운 단어가 없어요.", lock: "수강 등록 후 단어장이 열려요.", go: "강의실로" },
  uz: { h: "Lug‘at", sub: (n: number) => `Hozirgacha o‘rganilgan ${n} ta so‘z`, none: "Hali so‘z yo‘q.", lock: "Lug‘at kursga yozilgandan keyin ochiladi.", go: "Dars xonasiga" },
};

export default async function Words() {
  const me = await requireMe();
  const owner = me.role === "owner";
  const L = sLang(me);
  const t = T[L];
  const active = owner || (await isActiveStudent(me.tg_id));
  const lessons = active ? (await visibleLessons(owner)).filter((d) => d.words.length) : [];
  const n = lessons.reduce((a, d) => a + d.words.length, 0);
  if (!n) {
    return (<><div className="pg-h"><h1>{t.h}</h1></div><div className="panel empty"><p>{active ? t.none : t.lock}</p><Link className="st-btn" href="/class">{t.go}</Link></div></>);
  }
  return (
    <>
      <div className="pg-h"><h1>{t.h}</h1><p>{t.sub(n)}</p></div>
      <div className="panel">
        {lessons.map((d) => (
          <section key={d.id} aria-label={d.publish_date}>
            <h3 className="wd-date">{d.publish_date} · <span lang="ko">{d.title_ko}</span></h3>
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
  );
}
