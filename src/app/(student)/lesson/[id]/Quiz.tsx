"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Question } from "@/lib/daily";
import { saveScore } from "./actions";
import QText from "@/components/QText";

// 문제 — 한 번에 한 문제 (2026-12-11 개편). 고르면 바로 정답·이유 → [다음 문제] → 끝나면 점수 저장·요약.
// 이미 다 푼 수업은 요약부터 보여 주고 [다시 풀기]를 둔다.
// next = 결과 화면의 다음 단계 버튼 (문제 먼저 → 강의, 2026-12-11 대표)
export default function Quiz({ lessonId, questions, lang, prev, next }: { lessonId: number; questions: Question[]; lang: "uz" | "ko"; prev?: number[] | null; next?: { href: string; label: string } }) {
  const N = questions.length;
  const solved = !!prev && prev.length >= N && prev.slice(0, N).every((p) => p >= 0);
  const [picks, setPicks] = useState<number[]>(() => (solved ? prev!.slice(0, N) : questions.map(() => -1)));
  const [i, setI] = useState(solved ? N : 0);
  const [score, setScore] = useState<number | null>(solved ? count(prev!.slice(0, N)) : null);
  const qRef = useRef<HTMLParagraphElement>(null);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } qRef.current?.focus(); }, [i]);

  const L = lang === "ko"
    ? { n: (a: number) => `${a} / ${N}`, right: "정답이에요", wrong: "아쉬워요. 정답은", next: "다음 문제", end: "결과 보기",
        res: "오늘 문제 결과", of: `${N}문제 중`, ok: "맞힘", good: "좋아요. 이 역은 통과입니다.", soso: "틀린 문제는 복습 탭에 모여요.", again: "다시 풀기", review: "틀린 문제 복습", script: "듣기 대본 보기", m: "남자", f: "여자" }
    : { n: (a: number) => `${a} / ${N}`, right: "To‘g‘ri", wrong: "Afsus. To‘g‘ri javob:", next: "Keyingi savol", end: "Natijani ko‘rish",
        res: "Bugungi savollar natijasi", of: `${N} tadan`, ok: "to‘g‘ri", good: "Zo‘r. Bu bekatdan o‘tdingiz.", soso: "Xato savollar «Takrorlash» bo‘limida to‘planadi.", again: "Qayta yechish", review: "Xatolarni takrorlash", script: "Matnni ko‘rish", m: "Erkak", f: "Ayol" };

  function count(ps: number[]) { return ps.reduce((s, p, k) => s + (p === questions[k].answer ? 1 : 0), 0); }

  function pick(c: number) {
    if (picks[i] >= 0) return;
    setPicks(picks.map((p, k) => (k === i ? c : p)));
  }
  async function go() {
    if (i < N - 1) { setI(i + 1); return; }
    setI(N);
    const local = count(picks);
    setScore(local);
    const r = await saveScore(lessonId, picks);
    if (r.ok && typeof r.score === "number") setScore(r.score);
  }
  function restart() { setPicks(questions.map(() => -1)); setScore(null); setI(0); }

  if (i >= N) {
    const s = score ?? count(picks);
    return (
      <div className="dq-res" aria-live="polite">
        <p className="dq-res-h">{L.res}</p>
        <p className="dq-score"><b>{s}</b><span> / {N}</span></p>
        <p className="dq-res-p">{s === N ? L.good : L.soso}</p>
        <div className="btns">
          {next ? <a className="st-btn primary" href={next.href}>{next.label}</a> : null}
          {s < N && !next ? <Link className="st-btn" href="/review">{L.review}</Link> : null}
          <button type="button" className="dq-text" onClick={restart}>{L.again}</button>
        </div>
      </div>
    );
  }

  const q = questions[i];
  const p = picks[i];
  const why = lang === "ko" ? q.why_ko : q.why_uz;
  return (
    <div className="dq">
      <div className="dq-top">
        <span>{L.n(i + 1)}</span>
        <div className="bar thin" role="progressbar" aria-valuenow={i + 1} aria-valuemin={1} aria-valuemax={N} aria-label={L.n(i + 1)}><i style={{ width: `${((i + 1) / N) * 100}%` }} /></div>
      </div>
      {q.audio ? <audio key={q.audio} className="dq-audio" controls preload="none" src={q.audio} /> : null}
      {q.guide ? <p className="dq-guide" lang="ko">※ {q.guide}</p> : null}
      <p className="dq-q" lang="ko" tabIndex={-1} ref={qRef}><QText text={q.q} /></p>
      <div className="dq-ch">
        {q.choices.map((c, k) => {
          const cls = p < 0 ? "" : k === q.answer ? " ok" : k === p ? " no" : "";
          return (
            <button key={k} type="button" lang="ko" className={`dq-b${cls}`} aria-pressed={p === k} disabled={p >= 0} onClick={() => pick(k)}>
              <span className="dq-k">{k + 1}</span><span>{c}</span>
            </button>
          );
        })}
      </div>
      {p >= 0 ? (
        <>
          <p className={`dq-fb ${p === q.answer ? "ok" : "no"}`} aria-live="polite">
            {p === q.answer ? L.right : <>{L.wrong} <span lang="ko">{q.answer + 1}) {q.choices[q.answer]}</span></>}
            {why ? <span className="dq-why">{why}</span> : null}
          </p>
          {q.script?.length ? (
            <details className="dq-script">
              <summary>{L.script}</summary>
              {q.script.map((ln, k) => <p key={k} lang="ko"><b>{ln.who === "M" ? L.m : ln.who === "F" ? L.f : ""}</b> {ln.say}</p>)}
            </details>
          ) : null}
          <button type="button" className="st-btn primary dq-next" onClick={go}>{i < N - 1 ? L.next : L.end}</button>
        </>
      ) : null}
    </div>
  );
}
