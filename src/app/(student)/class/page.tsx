import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireMe } from "@/lib/session";
import { isActiveStudent, kstToday, KIND_KO, KIND_UZ } from "@/lib/daily";
import { visibleLessons, myProgress, lessonState, group, sLang, fmtMin, S } from "@/lib/student";
import LessonItem from "../LessonItem";

// 강의실 (2026-12-10) — 로그인한 학생의 첫 화면. 지금 할 수업 1개 + 학습 현황 + 전체 수업 목록
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Story TOPIK" };

const T = {
  ko: {
    h: "강의실", sub: "매일 저녁 7시(한국 시간)에 새 수업이 열려요.",
    todayW: "오늘의 단어", todayQ: "오늘의 문제",
    sum: "학습 현황", done: "완료", doneN: "완료한 수업", left: "남은 수업", avg: "평균 점수",
    now: "지금 할 수업", start: "수업 시작", cont: "이어서 보기", allDone: "올라온 수업을 모두 끝냈어요", allDoneP: "다음 수업은 저녁 7시에 열려요. 틀린 문제를 오답노트에서 복습해 보세요.", review: "오답노트 보기",
    all: "전체 수업", f: { all: "전체", lesson: "강의", live: "문제풀이", test: "주간 평가" },
    none: "아직 올라온 수업이 없어요", noneP: "첫 수업이 올라오면 텔레그램으로도 알려 드려요.",
    noneF: "이 종류의 수업은 아직 없어요.",
    lockH: "수강 등록 후 강의실이 열려요", lockP: "입금이 확인되면 매일 강의 15분 · 문제 10개 · 단어 5개를 바로 볼 수 있어요.", apply: "수강 신청하기", sample: "샘플 수업 보기", recent: "최근 수업",
    of: (a: number, b: number) => `${b}개 중 ${a}개`,
  },
  uz: {
    h: "Dars xonasi", sub: "Har kuni kechqurun 19:00 da (Koreya vaqti) yangi dars ochiladi.",
    todayW: "Bugungi so‘zlar", todayQ: "Bugungi savollar",
    sum: "O‘qish holati", done: "tugatildi", doneN: "Tugatilgan", left: "Qolgan", avg: "O‘rtacha ball",
    now: "Hozirgi dars", start: "Darsni boshlash", cont: "Davom ettirish", allDone: "Barcha darslarni tugatdingiz", allDoneP: "Keyingi dars kechqurun 19:00 da ochiladi. Xatolaringizni takrorlab chiqing.", review: "Xatolarni ko‘rish",
    all: "Barcha darslar", f: { all: "Hammasi", lesson: "Dars", live: "Masala yechish", test: "Haftalik test" },
    none: "Hali dars joylanmagan", noneP: "Birinchi dars chiqqanda Telegram orqali ham xabar beramiz.",
    noneF: "Bu turdagi dars hali yo‘q.",
    lockH: "Dars xonasi ro‘yxatdan o‘tgandan keyin ochiladi", lockP: "To‘lov tasdiqlangach, har kuni 15 daqiqalik dars, 10 ta savol va 5 ta so‘zni ko‘rishingiz mumkin.", apply: "Kursga yozilish", sample: "Namuna darsni ko‘rish", recent: "So‘nggi darslar",
    of: (a: number, b: number) => `${b} tadan ${a} tasi`,
  },
};

export default async function ClassRoom({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const me = await requireMe();
  const owner = me.role === "owner";
  const L = sLang(me);
  const t = T[L];
  const { f: fRaw } = await searchParams;
  const f = (["lesson", "live", "test"].includes(fRaw ?? "") ? fRaw : "all") as "all" | "lesson" | "live" | "test";
  const [active, lessons, prog] = await Promise.all([owner ? true : isActiveStudent(me.tg_id), visibleLessons(owner), myProgress(me.tg_id)]);

  const head = (
    <div className="pg-h"><h1>{t.h}</h1><p>{t.sub}</p></div>
  );

  // 수강 전 학생은 강의실 대신 홈(과정 소개 → 수강 신청)으로 (2026-12-11 대표)
  if (!active) redirect(L === "uz" ? "/uz?home=1" : "/?home=1");
  if (!active) {
    return (
      <>
        {head}
        <div className="panel empty">
          <h3>{t.lockH}</h3>
          <p>{t.lockP}</p>
          <div className="btns">
            <Link className="st-btn primary" href="/home">{t.apply}</Link>
            <Link className="st-btn" href={L === "uz" ? "/uz?home=1" : "/?home=1"}>{t.sample}</Link>
          </div>
        </div>
        {lessons.length ? (
          <section className="sec" aria-labelledby="recent">
            <h2 id="recent">{t.recent}</h2>
            <ul className="ls">{lessons.slice(0, 6).map((d) => <LessonItem key={d.id} d={d} L={L} locked />)}</ul>
          </section>
        ) : null}
      </>
    );
  }

  const today = kstToday();
  const todayL = lessons.find((d) => d.publish_date === today);
  const states = lessons.map((d) => ({ d, s: lessonState(d, prog.get(d.id)) }));
  const doneN = states.filter((x) => x.s.state === "done").length;
  const scored = states.filter((x) => x.s.score != null && x.d.questions.length);
  const avg = scored.length ? Math.round((scored.reduce((a, x) => a + (x.s.score! / x.d.questions.length) * 10, 0) / scored.length) * 10) / 10 : null;
  const pct = lessons.length ? Math.round((doneN / lessons.length) * 100) : 0;
  // 지금 할 수업: 오늘 수업이 안 끝났으면 오늘 것, 아니면 끝나지 않은 가장 최근 수업
  const next = (todayL && states.find((x) => x.d.id === todayL.id && x.s.state !== "done")) || states.find((x) => x.s.state !== "done");
  const list = states.filter((x) => f === "all" || group(x.d.kind) === f);
  const count = (g: string) => states.filter((x) => g === "all" || group(x.d.kind) === g).length;

  if (!lessons.length) {
    return (<>{head}<div className="panel empty"><h3>{t.none}</h3><p>{t.noneP}</p></div></>);
  }

  return (
    <>
      {head}
      {todayL ? (
        <nav className="quick" aria-label={L === "ko" ? "오늘 바로가기" : "Bugungi"}>
          {todayL.words.length ? <Link href={`/lesson/${todayL.id}#w`}>{t.todayW}</Link> : null}
          {todayL.questions.length ? <Link href={`/lesson/${todayL.id}#q`}>{t.todayQ}</Link> : null}
        </nav>
      ) : null}

      {next ? (
        <section className="panel now" aria-labelledby="nowH">
          <div>
            <p className="eye">{t.now} · {next.d.publish_date} · {L === "ko" ? KIND_KO[next.d.kind] : KIND_UZ[next.d.kind]}</p>
            <h3 id="nowH" lang="ko">{next.d.title_ko}</h3>
            {next.d.title_uz && L === "uz" ? <p className="uz">{next.d.title_uz}</p> : null}
            <div className="bar" role="presentation"><i style={{ width: `${next.s.pct}%` }} /></div>
            <p className="meta">{next.s.pct}%{next.s.dur ? ` · ${fmtMin(next.s.dur)}${S[L].min}` : ""} · {next.d.questions.length} {S[L].questions}</p>
          </div>
          <Link className="st-btn primary" href={`/lesson/${next.d.id}`}>▶ {next.s.state === "doing" ? t.cont : t.start}</Link>
        </section>
      ) : (
        <section className="panel empty">
          <h3>{t.allDone}</h3><p>{t.allDoneP}</p>
          <Link className="st-btn" href="/review">{t.review}</Link>
        </section>
      )}

      <section className="sec" aria-labelledby="sumH">
        <h2 id="sumH">{t.sum}</h2>
        <div className="panel sum">
          <div className="sum-pct">
            <b>{pct}<small>%</small></b>
            <div className="bar" role="presentation"><i style={{ width: `${pct}%` }} /></div>
            <span>{t.of(doneN, lessons.length)} {t.done}</span>
          </div>
          <dl className="stats">
            <div><dt>{t.doneN}</dt><dd>{doneN}</dd></div>
            <div><dt>{t.left}</dt><dd>{lessons.length - doneN}</dd></div>
            <div><dt>{t.avg}</dt><dd>{avg == null ? "—" : `${avg}/10`}</dd></div>
          </dl>
        </div>
      </section>

      <section className="sec" aria-labelledby="allH">
        <h2 id="allH">{t.all}</h2>
        <nav className="filters" aria-label={t.all}>
          {(["all", "lesson", "live", "test"] as const).map((k) => (
            <Link key={k} href={k === "all" ? "/class" : `/class?f=${k}`} aria-current={f === k ? "true" : undefined} scroll={false}>
              {t.f[k]}<span className="n">{count(k)}</span>
            </Link>
          ))}
        </nav>
        {list.length ? (
          <ul className="ls">{list.map((x) => <LessonItem key={x.d.id} d={x.d} p={prog.get(x.d.id)} L={L} />)}</ul>
        ) : <p className="panel">{t.noneF}</p>}
      </section>
    </>
  );
}
