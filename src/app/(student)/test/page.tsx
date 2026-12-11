import Link from "next/link";
import type { Metadata } from "next";
import { requireMe } from "@/lib/session";
import { isActiveStudent } from "@/lib/daily";
import { visibleLessons, myProgress, sLang } from "@/lib/student";
import LessonItem from "../LessonItem";

// 시험 (2026-12-11 개편) — 지금 있는 토요일 주간 평가를 먼저, 실전형 모의고사(2차)는 '준비 중' 한 줄. '공식' 표현 금지
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Story TOPIK" };

const T = {
  ko: {
    h: "시험",
    soonH: "실전형 모의고사는 준비 중이에요", soonP: "TOPIK II와 같은 시간·문항 수로 듣기·쓰기·읽기를 풀어 보는 시험이에요. 열리면 텔레그램으로 알려 드릴게요.",
    weekly: "주간 평가", weeklyP: "매주 토요일, 한 주 동안 배운 내용을 20문제로 확인해요.", none: "아직 주간 평가가 없어요. 첫 주 토요일에 열려요.", back: "강의실로",
  },
  uz: {
    h: "Test",
    soonH: "Amaliy sinov testi tayyorlanmoqda", soonP: "TOPIK II bilan bir xil vaqt va savollar soni bilan tinglash, yozish va o‘qishni yechasiz. Ochilganda Telegram orqali xabar beramiz.",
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
      <div className="pg-h"><h1>{t.h}</h1><p>{t.weeklyP}</p></div>
      <section aria-labelledby="wk">
        <h2 id="wk" className="sr">{t.weekly}</h2>
        {tests.length ? (
          <ul className="ls">{tests.map((d) => <LessonItem key={d.id} d={d} p={prog.get(d.id)} L={L} locked={!active} />)}</ul>
        ) : (
          <div className="panel empty"><p>{t.none}</p><Link className="st-btn" href="/class">{t.back}</Link></div>
        )}
      </section>
      <section className="sec soon" aria-labelledby="soonH">
        <h2 id="soonH">{t.soonH}</h2>
        <p>{t.soonP}</p>
      </section>
    </>
  );
}
