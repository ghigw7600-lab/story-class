import Link from "next/link";
import type { Metadata } from "next";
import { requireMe } from "@/lib/session";
import { isActiveStudent, kstToday, KIND_KO, KIND_UZ } from "@/lib/daily";
import { visibleLessons, myProgress, myClass, lessonState, weekNo, thisWeek, sLang, fmtMin, S } from "@/lib/student";
import MetroLine from "@/components/MetroLine";
import "@/components/metro.css";
import LessonItem from "../LessonItem";
import { enrollView, payDeadline, kstShort } from "@/lib/enroll";

// 강의실 (2026-12-11 개편) — 오늘 할 수업 1개(주 버튼 1개) → 노선도(몇 주차) → 이번 주 → 놓친 수업.
// 통계 패널·필터는 뺐다 (지금 할 일만). 우즈벡어는 현지인 확인 필요.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Story TOPIK" };

const T = {
  ko: {
    h: "강의실",
    sub: (w: number) => (w ? `${w}주차 · 매일 19:00 새 수업` : "매일 19:00 새 수업"),
    today: "오늘 수업", missed: "놓친 수업", start: "수업 시작", cont: "이어서 보기",
    wait: "오늘 수업은 19:00에 열려요", waitP: "열리면 텔레그램으로도 알려 드려요.",
    allDone: "오늘 수업까지 모두 끝냈어요", allDoneP: "내일 19:00에 다음 역으로 출발합니다. 그 사이 틀린 문제를 복습해 보세요.", review: "복습하러 가기",
    none: "아직 올라온 수업이 없어요", noneP: "첫 수업이 올라오면 텔레그램으로 알려 드려요.",
    line: { from: "2급", to: "3급", label: (w: number) => `12주 중 ${w}주차`, here: "지금 위치" },
    week: "이번 주", missedH: "놓친 수업", past: "지난 수업 전체 보기", pastH: "지난 수업",
    days: ["월", "화", "수", "목", "금", "토"],
    st: { done: "완료", doing: "학습 중", new: "안 봄", soon: "예정", none: "수업 없음" },
    left: (n: number) => `${n}개`,
    gate: {
      none: { h: "아직 수강 신청된 반이 없어요", p: "수준 테스트를 보고 반을 신청한 뒤 입금하면, 매일 수업이 여기에 열려요.", cta: "수강 신청하기", alt: "과정 소개 보기" },
      applied: { h: "입금을 기다리고 있어요", p: (c: string, d: string) => `${c} · ${d}(한국 시간)까지 입금 사진을 보내 주세요. 기한이 지나면 신청이 취소돼요.`, cta: "입금 사진 보내기" },
      proof: { h: "수강 신청이 완료됐어요", p: (c: string) => `${c} · 원장님이 입금을 확인하면 수업이 열리고 텔레그램으로 알려 드려요.`, cta: "내 신청 보기" },
      free_wait: { h: "신청을 확인하고 있어요", p: (c: string) => `${c} · 확인되면 텔레그램으로 알려 드려요.`, cta: "내 신청 보기" },
    },
  },
  uz: {
    h: "Dars xonasi",
    sub: (w: number) => (w ? `${w}-hafta · har kuni 19:00 da yangi dars` : "Har kuni 19:00 da yangi dars"),
    today: "Bugungi dars", missed: "O‘tkazib yuborilgan dars", start: "Darsni boshlash", cont: "Davom ettirish",
    wait: "Bugungi dars 19:00 da ochiladi", waitP: "Ochilganda Telegram orqali ham xabar beramiz.",
    allDone: "Bugungi darsgacha hammasini tugatdingiz", allDoneP: "Ertaga 19:00 da keyingi bekatga yo‘l olamiz. Shu orada xatolaringizni takrorlang.", review: "Takrorlashga o‘tish",
    none: "Hali dars joylanmagan", noneP: "Birinchi dars chiqqanda Telegram orqali xabar beramiz.",
    line: { from: "2-daraja", to: "3-daraja", label: (w: number) => `12 haftadan ${w}-hafta`, here: "Hozir shu yerdasiz" },
    week: "Shu hafta", missedH: "O‘tkazib yuborilgan darslar", past: "Barcha o‘tgan darslar", pastH: "O‘tgan darslar",
    days: ["Du", "Se", "Ch", "Pa", "Ju", "Sh"],
    st: { done: "Tugatildi", doing: "Davom etmoqda", new: "Ko‘rilmagan", soon: "Kutilmoqda", none: "Dars yo‘q" },
    left: (n: number) => `${n} ta`,
    gate: {
      none: { h: "Hali kursga yozilmagansiz", p: "Daraja testini topshirib, guruhga yoziling va to‘lov qiling — har kungi darslar shu yerda ochiladi.", cta: "Kursga yozilish", alt: "Kurs haqida" },
      applied: { h: "To‘lovingizni kutyapmiz", p: (c: string, d: string) => `${c} · ${d} gacha (Koreya vaqti) to‘lov chekini yuboring. Muddat o‘tsa, ariza bekor bo‘ladi.`, cta: "To‘lov chekini yuborish" },
      proof: { h: "Kursga yozilish yakunlandi", p: (c: string) => `${c} · To‘lov tasdiqlangach darslar ochiladi va Telegram orqali xabar beramiz.`, cta: "Arizamni ko‘rish" },
      free_wait: { h: "Arizangiz ko‘rib chiqilmoqda", p: (c: string) => `${c} · Tasdiqlangach Telegram orqali xabar beramiz.`, cta: "Arizamni ko‘rish" },
    },
  },
};

const kstHour = () => new Date(Date.now() + 9 * 3600_000).getUTCHours();

export default async function ClassRoom({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const me = await requireMe();
  const owner = me.role === "owner";
  const L = sLang(me);
  const t = T[L];
  const { all } = await searchParams;
  const [active, lessons, prog, cls] = await Promise.all([
    owner ? true : isActiveStudent(me.tg_id), visibleLessons(owner), myProgress(me.tg_id), owner ? null : myClass(me.tg_id),
  ]);

  // 몇 주차: 반 시작일 기준. 원장은 가장 오래된 수업 날짜 기준
  const start = cls?.starts_on ?? (lessons.length ? lessons[lessons.length - 1].publish_date : null);
  const w = weekNo(start);
  const head = <div className="pg-h"><h1>{t.h}</h1><p>{t.sub(w)}</p></div>;

  // 수강 전 학생도 강의실에 들어옴 (2026-12-11 대표) — 내 신청 상태 + 다음 할 일 1개
  if (!active) {
    const v = enrollView(cls);
    const g = t.gate;
    const name = cls?.name ?? "";
    const panel = v === "applied" ? (
      <section className="panel empty"><h2>{g.applied.h}</h2><p>{g.applied.p(name, kstShort(payDeadline(cls!.created_at)))}</p><Link className="st-btn primary" href="/home">{g.applied.cta}</Link></section>
    ) : v === "proof" || v === "free_wait" ? (
      <section className="panel empty"><h2>{g[v].h}</h2><p>{g[v].p(name)}</p><Link className="st-btn" href="/my">{g[v].cta}</Link></section>
    ) : (
      <section className="panel empty"><h2>{g.none.h}</h2><p>{g.none.p}</p>
        <div className="btns"><Link className="st-btn primary" href="/home">{g.none.cta}</Link><Link className="st-btn" href={L === "uz" ? "/uz?home=1" : "/?home=1"}>{g.none.alt}</Link></div>
      </section>
    );
    return (<><div className="pg-h"><h1>{t.h}</h1><p>{t.sub(0)}</p></div>{panel}</>);
  }

  if (!lessons.length) {
    return (<>{head}<section className="panel empty"><h2>{t.none}</h2><p>{t.noneP}</p></section></>);
  }

  const today = kstToday();
  const states = lessons.map((d) => ({ d, s: lessonState(d, prog.get(d.id)) }));
  const todayX = states.find((x) => x.d.publish_date === today);
  const undone = states.filter((x) => x.s.state !== "done");
  // 지금 할 수업: 오늘 것이 안 끝났으면 오늘 것, 아니면 가장 최근의 안 끝난 수업
  const next = todayX && todayX.s.state !== "done" ? todayX : undone[0];
  const missed = undone.filter((x) => x.d.publish_date < today && x !== next);
  const kind = (k: string) => (L === "ko" ? KIND_KO[k] : KIND_UZ[k]) ?? "";

  // 오늘 수업 칸: 할 수업이 있으면 그것, 없으면 '19:00에 열려요' 또는 '모두 끝냄'
  const nowPanel = next ? (
    <section className="panel now" aria-labelledby="nowH">
      <div>
        <p className="eye">{next === todayX ? t.today : t.missed} · {next.d.publish_date} · {kind(next.d.kind)}</p>
        <h2 id="nowH" lang="ko">{next.d.title_ko}</h2>
        {next.d.title_uz && L === "uz" ? <p className="uz">{next.d.title_uz}</p> : null}
        <div className="bar" role="progressbar" aria-valuenow={next.s.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${next.s.pct}%`}><i style={{ width: `${next.s.pct}%` }} /></div>
        <p className="meta">{next.s.pct}%{next.s.dur ? ` · ${fmtMin(next.s.dur)}${S[L].min}` : ""} · {next.d.questions.length} {S[L].questions} · {next.d.words.length} {S[L].words}</p>
      </div>
      <Link className="st-btn primary" href={`/lesson/${next.d.id}`}>{next.s.state === "doing" ? t.cont : t.start}</Link>
    </section>
  ) : !todayX && kstHour() < 19 ? (
    <section className="panel empty"><h2>{t.wait}</h2><p>{t.waitP}</p></section>
  ) : (
    <section className="panel empty"><h2>{t.allDone}</h2><p>{t.allDoneP}</p><Link className="st-btn" href="/review">{t.review}</Link></section>
  );

  // 이번 주 월~토: 날짜별 상태를 글자로
  const week = thisWeek().map((date, i) => {
    const x = states.find((y) => y.d.publish_date === date);
    const st = x ? x.s.state : date > today || (date === today && kstHour() < 19) ? "soon" : "none";
    return { date, day: t.days[i], x, st: st as keyof typeof t.st };
  });

  return (
    <>
      {head}
      {nowPanel}

      <MetroLine className="st-metro" at={Math.max(0, w)} from={t.line.from} to={t.line.to} label={t.line.label(Math.max(1, w))} here={t.line.here} />

      <section className="sec" aria-labelledby="wkH">
        <h2 id="wkH">{t.week}</h2>
        <ol className="wk">
          {week.map((d) => {
            const inner = (
              <>
                <span className="wk-d">{d.day} <small>{d.date.slice(5).replace("-", ".")}</small></span>
                <span className={`wk-s ${d.st}`}>{t.st[d.st]}</span>
              </>
            );
            return (
              <li key={d.date} aria-current={d.date === today ? "date" : undefined}>
                {d.x ? <Link href={`/lesson/${d.x.d.id}`}>{inner}</Link> : <div>{inner}</div>}
              </li>
            );
          })}
        </ol>
      </section>

      {missed.length ? (
        <section className="sec" aria-labelledby="msH">
          <h2 id="msH">{t.missedH} <small className="n">{t.left(missed.length)}</small></h2>
          <ul className="ls">{missed.slice(0, 4).map((x) => <LessonItem key={x.d.id} d={x.d} p={prog.get(x.d.id)} L={L} />)}</ul>
        </section>
      ) : null}

      {all ? (
        <section className="sec" id="past" aria-labelledby="pastH">
          <h2 id="pastH">{t.pastH}</h2>
          <ul className="ls">{states.map((x) => <LessonItem key={x.d.id} d={x.d} p={prog.get(x.d.id)} L={L} />)}</ul>
        </section>
      ) : (
        <p className="more"><Link href="/class?all=1#past" scroll={false}>{t.past}</Link></p>
      )}
    </>
  );
}
