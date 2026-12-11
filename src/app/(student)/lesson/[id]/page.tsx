import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMe } from "@/lib/session";
import { sLang, myProgress } from "@/lib/student";
import { getDaily, isActiveStudent, KIND_KO, KIND_UZ } from "@/lib/daily";
import Watch from "./Watch";
import Quiz from "./Quiz";
import { classGroupLinks, directContact } from "@/lib/questions";
import "./lesson.css";

// 학생이 매일 받는 수업 화면 (2026-12-11 개편) — 봇 [▶️ Darsni boshlash] → 미니앱 → 여기
// 순서 (2026-12-11 대표): ① 문제 먼저(강의에 같은 유형이 나옴) → ② 강의 → ③ 단어. 강의는 바로 봐도 됨(유도만).
// 질문은 반 그룹방 또는 원장 1:1.
export const dynamic = "force-dynamic";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMe();
  const { id } = await params;
  const d = await getDaily(Number(id));
  if (!d) notFound();
  const owner = me.role === "owner";
  const lang = sLang(me);
  const T = lang === "ko"
    ? { locked: "수강 중인 학생만 볼 수 있어요.", lockedP: "입금이 확인되면 열려요.", home: "강의실로", draft: "검수 전 미리보기 (학생에게는 아직 안 보여요)",
        steps: ["문제", "강의", "단어"], stepsL: "수업 순서", words: "오늘의 단어", quiz: "먼저 풀어 보세요", lecture: "강의",
        quizP: "문제 10개, 약 5분이에요. 강의에 같은 유형이 나와서 풀어 보고 들으면 훨씬 잘 들려요.", skip: "바로 강의 보기",
        toLecture: "강의 보러 가기", endSub: (s: number, n: number) => `강의 전 점수 ${s}/${n} — 다시 풀어 보면 달라졌을 거예요.`, endNoQ: "오늘 문제도 풀어 보세요.", again: "문제 다시 풀기", solveNow: "문제 풀기",
        askH: "모르는 게 있나요?", ask: "반 그룹방에 물어보세요. 그룹에서 묻기 어려우면 원장님께 1:1로 보내도 됩니다.", dm: "원장님께 1:1로", noLesson: "이 날은 강의 없이 문제만 있어요.", back: "강의실" }
    : { locked: "Bu dars faqat o‘quvchilar uchun.", lockedP: "To‘lov tasdiqlangandan keyin ochiladi.", home: "Dars xonasiga", draft: "",
        steps: ["Savollar", "Dars", "So‘zlar"], stepsL: "Dars tartibi", words: "Bugungi so‘zlar", quiz: "Avval yechib ko‘ring", lecture: "Dars",
        quizP: "10 ta savol, taxminan 5 daqiqa. Darsda xuddi shunday savollar chiqadi — avval yechsangiz, dars yaxshiroq tushunarli bo‘ladi.", skip: "Darsga o‘tish",
        toLecture: "Darsni ko‘rish", endSub: (s: number, n: number) => `Darsdan oldingi ball: ${s}/${n} — qayta yechib ko‘ring.`, endNoQ: "Bugungi savollarni ham yechib ko‘ring.", again: "Qayta yechish", solveNow: "Savollarni yechish",
        askH: "Tushunmagan joyingiz bormi?", ask: "Guruhingizda so‘rang. Guruhda noqulay bo‘lsa, direktorga shaxsan yozing.", dm: "Direktorga shaxsan yozish", noLesson: "Bu kunda faqat savollar bor.", back: "Dars xonasi" };

  const open = owner || (d.status === "posted" && (await isActiveStudent(me.tg_id)));
  if (!open) {
    return (<div className="panel empty"><h1 className="dl-lock">{T.locked}</h1><p>{T.lockedP}</p><Link className="st-btn" href="/class">{T.home}</Link></div>);
  }

  const [groups, dm, prog] = await Promise.all([classGroupLinks(me.tg_id), directContact(), myProgress(me.tg_id)]);
  const p = prog.get(d.id);
  const steps = [
    d.questions.length ? { id: "q", label: T.steps[0], done: p?.score != null } : null,
    d.lesson ? { id: "v", label: T.steps[1], done: !!p?.finished } : null,
    d.words.length ? { id: "w", label: T.steps[2], done: false } : null,
  ].filter(Boolean) as { id: string; label: string; done: boolean }[];

  return (
    <div className="wrap dl">
      <p className="dl-back">{owner ? <Link href="/admin/lessons">← 수업 관리</Link> : <Link href="/class">← {T.back}</Link>}</p>
      {owner && d.status !== "posted" ? <div className="notice">{T.draft}</div> : null}
      <p className="dl-eye">{d.publish_date} · {lang === "ko" ? KIND_KO[d.kind] : KIND_UZ[d.kind]}</p>
      <h1 lang="ko">{d.title_ko}</h1>
      {d.title_uz && lang === "uz" ? <p className="dl-sub">{d.title_uz}</p> : null}

      {steps.length > 1 ? (
        <nav className="dl-steps" aria-label={T.stepsL}>
          <ol>{steps.map((s, k) => (
            <li key={s.id} className={s.done ? "done" : ""}><a href={`#${s.id}`}><span className="n" aria-hidden="true">{k + 1}</span>{s.label}</a></li>
          ))}</ol>
        </nav>
      ) : null}

      {d.questions.length ? (
        <section id="q" aria-labelledby="qH" className="dl-sec dl-first">
          <h2 id="qH">{T.quiz}</h2>
          <p className="dl-lead">{T.quizP}{d.lesson ? <> <a href="#v">{T.skip}</a></> : null}</p>
          <div className="panel"><Quiz lessonId={d.id} questions={d.questions} lang={lang} prev={p?.answers ?? null} next={d.lesson ? { href: "#v", label: T.toLecture } : undefined} /></div>
        </section>
      ) : null}

      {d.lesson ? (
        <section id="v" aria-labelledby="vH" className="dl-sec">
          <h2 id="vH">{T.lecture}</h2>
          <Watch id={d.id} lesson={d.lesson} lang={lang} resumeAt={p?.finished ? 0 : p?.watched_sec ?? 0}
            endSub={!d.questions.length ? undefined : p?.score != null ? T.endSub(p.score, d.questions.length) : T.endNoQ}
            endCta={d.questions.length ? { href: "#q", label: p?.score != null ? T.again : T.solveNow } : undefined} />
        </section>
      ) : <p className="muted">{T.noLesson}</p>}

      {d.words.length ? (
        <section id="w" aria-labelledby="wH" className="dl-sec">
          <h2 id="wH">{T.words}</h2>
          <dl className="dl-words panel">
            {d.words.map((w) => (
              <div key={w.ko}>
                <dt lang="ko">{w.ko}</dt>
                <dd>{w.uz}{w.ex_ko ? <span className="ex" lang="ko">{w.ex_ko}</span> : null}{w.ex_uz && lang === "uz" ? <span className="ex">{w.ex_uz}</span> : null}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {groups.length || dm ? (
        <section className="dl-sec dl-ask" aria-labelledby="askH">
          <h2 id="askH">{T.askH}</h2>
          <p>{T.ask}</p>
          <div className="btns">
            {groups.map((g) => <a key={g.link} className="st-btn" href={g.link} target="_blank" rel="noopener">{g.name}</a>)}
            {dm ? <a className="st-btn" href={`https://t.me/${dm}`} target="_blank" rel="noopener">{T.dm}</a> : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
