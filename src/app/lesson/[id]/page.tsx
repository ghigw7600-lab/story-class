import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMe } from "@/lib/session";
import { getDaily, isActiveStudent, KIND_KO, KIND_UZ } from "@/lib/daily";
import LessonPlayer from "@/components/LessonPlayer";
import Quiz from "./Quiz";
import "./lesson.css";

// 학생이 매일 받는 수업 화면 (2026-12-10) — 봇 [▶️ Darsni boshlash] → 미니앱 → 여기
// 순서: 강의 → 단어 5 → 문제 10. 질문은 봇 1:1방으로.
export const dynamic = "force-dynamic";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMe();
  const { id } = await params;
  const d = await getDaily(Number(id));
  if (!d) notFound();
  const owner = me.role === "owner";
  const lang = owner ? "ko" : "uz";
  const T = lang === "ko"
    ? { locked: "수강 중인 학생만 볼 수 있어요.", lockedP: "입금이 확인되면 열려요.", home: "내 화면으로", draft: "검수 전 미리보기 (학생에게는 아직 안 보여요)", words: "오늘의 단어 5개", quiz: "문제", ask: "모르는 게 있으면 봇 대화방에 질문을 남기세요. 원장님이 답해요.", noLesson: "이 날은 강의 없이 문제만 있어요." }
    : { locked: "Bu dars faqat o‘quvchilar uchun.", lockedP: "To‘lov tasdiqlangandan keyin ochiladi.", home: "Mening sahifam", draft: "", words: "Bugungi 5 ta so‘z", quiz: "Savollar", ask: "Tushunmagan joyingiz bo‘lsa — botdagi chatga yozing. Direktor javob beradi.", noLesson: "Bu kunda faqat savollar bor." };

  const open = owner || (d.status === "posted" && (await isActiveStudent(me.tg_id)));
  const head = (
    <div className="top"><b>Story TOPIK</b><span className="grow" />{owner ? <Link href="/admin/lessons">관리</Link> : <Link href="/home">{T.home}</Link>}</div>
  );
  if (!open) {
    return (<>{head}<div className="wrap"><div className="card"><p><b>{T.locked}</b></p><p className="muted">{T.lockedP}</p></div></div></>);
  }

  return (
    <>{head}
      <div className="wrap dl">
        {owner && d.status !== "posted" ? <div className="notice">{T.draft}</div> : null}
        <p className="dl-eye">{d.publish_date} · {lang === "ko" ? KIND_KO[d.kind] : KIND_UZ[d.kind]}</p>
        <h1 lang="ko">{d.title_ko}</h1>
        {d.title_uz && lang === "uz" ? <p className="dl-sub">{d.title_uz}</p> : null}

        {d.lesson ? <LessonPlayer lesson={d.lesson} lang={lang} /> : <p className="muted">{T.noLesson}</p>}

        {d.words.length ? (
          <section aria-labelledby="w">
            <h2 id="w">{T.words}</h2>
            <dl className="dl-words">
              {d.words.map((w) => (
                <div key={w.ko}>
                  <dt lang="ko">{w.ko}</dt>
                  <dd>{w.uz}{w.ex_ko ? <span className="ex" lang="ko">{w.ex_ko}</span> : null}{w.ex_uz && lang === "uz" ? <span className="ex">{w.ex_uz}</span> : null}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        {d.questions.length ? (
          <section aria-labelledby="q">
            <h2 id="q">{T.quiz} ({d.questions.length})</h2>
            <Quiz lessonId={d.id} questions={d.questions} lang={lang} />
          </section>
        ) : null}

        <p className="dl-ask">❓ {T.ask}</p>
      </div>
    </>
  );
}
