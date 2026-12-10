import Link from "next/link";
import type { Metadata } from "next";
import { requireMe } from "@/lib/session";
import { isActiveStudent } from "@/lib/daily";
import { visibleLessons, myProgress, sLang } from "@/lib/student";
import LessonItem from "../LessonItem";

// 모의고사 (2026-12-10) — 실전 CBT는 2차. 지금은 '준비 중' 안내 + 토요일 주간 평가 모음
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Story TOPIK" };

const T = {
  ko: {
    h: "모의고사", sub: "실제 TOPIK II와 같은 시간·문항 수로 풀어 보는 시험이에요.",
    soonH: "실전 모의고사를 준비하고 있어요", soonP: "듣기·쓰기·읽기를 실제 시험처럼 풀고 3·4급 합격선과 비교해 드려요. 열리면 텔레그램으로 알려 드릴게요.",
    weekly: "주간 평가", weeklyP: "매주 토요일, 한 주 동안 배운 내용을 20문제로 확인해요.", none: "아직 주간 평가가 없어요. 첫 주 토요일에 열려요.", back: "강의실로",
  },
  uz: {
    h: "Sinov test", sub: "Haqiqiy TOPIK II bilan bir xil vaqt va savollar soni.",
    soonH: "Sinov testi tayyorlanmoqda", soonP: "Tinglash, yozish va o‘qishni haqiqiy imtihondagidek yechib, 3-4 daraja chegarasi bilan solishtirasiz. Ochilganda Telegram orqali xabar beramiz.",
    weekly: "Haftalik test", weeklyP: "Har shanba hafta davomida o‘rganganlaringizni 20 ta savol bilan tekshirasiz.", none: "Hali haftalik test yo‘q. Birinchi hafta shanba kuni ochiladi.", back: "Dars xonasiga",
  },
};

export default async function TestPage() {
  const me = await requireMe();
  const owner = me.role === "owner";
  const L = sLang(me);
  const t = T[L];
  const [active, lessons, prog] = await Promise.all([owner ? true : isActiveStudent(me.tg_id), visibleLessons(owner), myProgress(me.tg_id)]);
  const tests = lessons.filter((d) => d.kind === "test");
  return (
    <>
      <div className="pg-h"><h1>{t.h}</h1><p>{t.sub}</p></div>
      <div className="panel empty">
        <h3>{t.soonH}</h3>
        <p>{t.soonP}</p>
      </div>
      <section className="sec" aria-labelledby="wk">
        <h2 id="wk">{t.weekly}</h2>
        <p className="pg-note">{t.weeklyP}</p>
        {tests.length ? (
          <ul className="ls">{tests.map((d) => <LessonItem key={d.id} d={d} p={prog.get(d.id)} L={L} locked={!active} />)}</ul>
        ) : (
          <div className="panel empty"><p>{t.none}</p><Link className="st-btn" href="/class">{t.back}</Link></div>
        )}
      </section>
    </>
  );
}
