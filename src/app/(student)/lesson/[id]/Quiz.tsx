"use client";
import { useState } from "react";
import type { Question } from "@/lib/daily";
import { saveScore } from "./actions";

// 문제 10개 — 고르면 바로 정답·이유, 다 풀면 점수 저장
export default function Quiz({ lessonId, questions, lang }: { lessonId: number; questions: Question[]; lang: "uz" | "ko" }) {
  const [picks, setPicks] = useState<number[]>(() => questions.map(() => -1));
  const [saved, setSaved] = useState<number | null>(null);
  const L = lang === "ko"
    ? { right: "정답", wrong: "오답 — 정답:", done: (n: number) => `결과: ${questions.length}문제 중 ${n}개 정답`, left: (n: number) => `남은 문제 ${n}개` }
    : { right: "To‘g‘ri", wrong: "Xato — to‘g‘ri javob:", done: (n: number) => `Natija: ${questions.length} tadan ${n} ta to‘g‘ri`, left: (n: number) => `Qolgan savollar: ${n} ta` };
  const left = picks.filter((p) => p < 0).length;

  async function pick(i: number, c: number) {
    if (picks[i] >= 0) return;
    const next = picks.map((p, k) => (k === i ? c : p));
    setPicks(next);
    if (next.every((p) => p >= 0)) {
      const r = await saveScore(lessonId, next);
      setSaved(r.ok && typeof r.score === "number" ? r.score : next.reduce((s, p, k) => s + (p === questions[k].answer ? 1 : 0), 0));
    }
  }

  return (
    <div className="dq">
      <ol>
        {questions.map((q, i) => {
          const p = picks[i];
          return (
            <li key={i} className="card">
              <p className="dq-q" lang="ko">{i + 1}. {q.q}</p>
              <div className="dq-ch">
                {q.choices.map((c, k) => {
                  const cls = p < 0 ? "" : k === q.answer ? " ok" : k === p ? " no" : "";
                  return <button key={k} type="button" lang="ko" className={`dq-b${cls}`} aria-pressed={p === k} disabled={p >= 0} onClick={() => pick(i, k)}>{k + 1}) {c}</button>;
                })}
              </div>
              {p >= 0 && (
                <p className={`dq-fb ${p === q.answer ? "ok" : "no"}`} aria-live="polite">
                  {p === q.answer ? `✅ ${L.right}` : `❌ ${L.wrong} ${q.answer + 1}) ${q.choices[q.answer]}`}
                  {(lang === "ko" ? q.why_ko : q.why_uz) ? <span className="dq-why">{lang === "ko" ? q.why_ko : q.why_uz}</span> : null}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <p className="dq-sum" aria-live="polite">{saved !== null ? L.done(saved) : L.left(left)}</p>
    </div>
  );
}
