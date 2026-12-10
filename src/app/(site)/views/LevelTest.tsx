"use client";
import { useEffect, useState } from "react";
import { LEVEL_QS, judge } from "@/lib/level";
import { botLink, type Lang } from "@/lib/site";

// TOPIK 수준 테스트 화면 — 시작 → 한 문제씩 → 결과(급 · 맞힌 수 · 다음 단계). 로그인 없음, 결과는 이 기기에만.
const T = {
  ko: {
    h: "내 TOPIK 수준 테스트", sub: "문법·어휘 20문제 · 약 5분 · 무료. 로그인 없이 바로 풀 수 있어요.",
    note: "듣기·쓰기는 포함하지 않은 간단 진단이에요. 정확한 급수는 실제 시험이나 원장 상담으로 확인하세요.",
    start: "테스트 시작", of: (a: number, b: number) => `${a} / ${b}`, next: "다음", see: "결과 보기", prev: "이전",
    rh: "내 예상 수준", lv: ["1급 준비 단계", "TOPIK 1급 수준", "TOPIK 2급 수준", "TOPIK 3급 수준", "TOPIK 4급 이상"],
    score: (n: number) => `20문제 중 ${n}개 정답`, band: (b: number) => `${b}급 문제`,
    adv: [
      "기초 문장부터 차근차근 시작하면 돼요. 어학당 1~2급 과정과 함께 매일 단어를 익혀 보세요.",
      "기본 문장은 잘 알고 있어요. 2급 문법(-(으)니까, -(으)려고 등)을 굳히면 TOPIK II 도전을 준비할 수 있어요.",
      "Story TOPIK 과정에 딱 맞는 수준이에요. 매일 15분 강의와 문제 10개로 3급 합격을 목표로 해 보세요.",
      "3급 수준이에요. 4급 표현(-는데도, -는 김에 등)과 읽기 속도를 올리면 4급도 가능해요.",
      "4급 이상이에요. 쓰기(51~54번)와 고급 읽기로 5·6급을 준비해 보세요.",
    ],
    send: "결과 보내고 무료 상담 받기", course: "Story TOPIK 수업 보기", again: "다시 풀기",
  },
  uz: {
    h: "TOPIK darajangizni bilib oling", sub: "Grammatika va so‘z bo‘yicha 20 ta savol · taxminan 5 daqiqa · bepul. Ro‘yxatdan o‘tmasdan yechishingiz mumkin.",
    note: "Bu tinglash va yozishsiz qisqa test. Aniq darajani haqiqiy imtihon yoki direktor bilan suhbatda bilib olasiz.",
    start: "Testni boshlash", of: (a: number, b: number) => `${a} / ${b}`, next: "Keyingi", see: "Natijani ko‘rish", prev: "Oldingi",
    rh: "Taxminiy darajangiz", lv: ["1-darajaga tayyorgarlik", "TOPIK 1-daraja", "TOPIK 2-daraja", "TOPIK 3-daraja", "TOPIK 4-daraja va undan yuqori"],
    score: (n: number) => `20 ta savoldan ${n} tasi to‘g‘ri`, band: (b: number) => `${b}-daraja`,
    adv: [
      "Oddiy gaplardan boshlang. Universitetlar qoshidagi til o‘rgatish markazlarining 1-2 daraja dasturi bilan birga har kuni so‘z yodlang.",
      "Oddiy gaplarni yaxshi bilasiz. 2-daraja grammatikasini (-(으)니까, -(으)려고) mustahkamlasangiz, TOPIK II ga tayyorlanishingiz mumkin.",
      "Story TOPIK dasturi aynan siz uchun. Har kuni 15 daqiqalik dars va 10 ta savol bilan 3-darajani maqsad qiling.",
      "Sizning darajangiz — 3-daraja. 4-daraja iboralari (-는데도, -는 김에) va o‘qish tezligini oshirsangiz, 4-daraja ham mumkin.",
      "Sizning darajangiz — 4-daraja va undan yuqori. 5-6 daraja uchun yozish (51-54) va murakkab o‘qishga tayyorlaning.",
    ],
    send: "Natijani yuborib, bepul maslahat olish", course: "Story TOPIK darslarini ko‘rish", again: "Qaytadan yechish",
  },
};

export default function LevelTest({ lang }: { lang: Lang }) {
  const t = T[lang];
  const n = LEVEL_QS.length;
  const [step, setStep] = useState(-1); // -1 시작 · 0..n-1 문제 · n 결과
  const [picks, setPicks] = useState<number[]>([]);
  useEffect(() => { if (step >= 0) document.getElementById("lt")?.focus(); }, [step]);

  if (step < 0) {
    return (
      <div className="lt">
        <h1>{t.h}</h1>
        <p className="lt-sub">{t.sub}</p>
        <p className="lt-note">{t.note}</p>
        <button type="button" className="s-btn primary lt-go" onClick={() => { setPicks([]); setStep(0); }}>{t.start}</button>
      </div>
    );
  }

  if (step >= n) {
    const r = judge(picks);
    return (
      <div className="lt" id="lt" tabIndex={-1}>
        <p className="lt-eye">{t.rh}</p>
        <h1>{t.lv[r.level]}</h1>
        <p className="lt-score">{t.score(r.score)}</p>
        <ul className="lt-bands">
          {r.byBand.map((v, i) => (
            <li key={i}><span>{t.band(i + 1)}</span><span className="bar" role="presentation"><i style={{ width: `${(v / 5) * 100}%` }} /></span><b>{v}/5</b></li>
          ))}
        </ul>
        <p className="lt-adv">{t.adv[r.level]}</p>
        <div className="lt-btns">
          <a className="s-btn primary" href={botLink(`lv_${r.level}`)}>{t.send}</a>
          <a className="s-btn" href={lang === "uz" ? "/uz?home=1" : "/?home=1"}>{t.course}</a>
        </div>
        <button type="button" className="lt-again s-link" onClick={() => { setPicks([]); setStep(0); }}>{t.again}</button>
      </div>
    );
  }

  const q = LEVEL_QS[step];
  const cur = picks[step];
  const choose = (i: number) => { const p = [...picks]; p[step] = i; setPicks(p); };
  return (
    <div className="lt" id="lt" tabIndex={-1}>
      <div className="lt-prog">
        <span>{t.of(step + 1, n)}</span>
        <span className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={n} aria-valuenow={step + 1}><i style={{ width: `${((step + 1) / n) * 100}%` }} /></span>
      </div>
      <p className="lt-q" lang="ko">{q.q}</p>
      <div className="lt-ch" role="radiogroup" aria-label={q.q}>
        {q.choices.map((c, i) => (
          <button key={i} type="button" role="radio" aria-checked={cur === i} className="lt-c" lang="ko" onClick={() => choose(i)}>
            <span className="n">{i + 1}</span>{c}
          </button>
        ))}
      </div>
      <div className="lt-nav">
        {step > 0 ? <button type="button" className="s-btn" onClick={() => setStep(step - 1)}>{t.prev}</button> : <span />}
        <button type="button" className="s-btn primary" disabled={cur == null} onClick={() => setStep(step + 1)}>{step === n - 1 ? t.see : t.next}</button>
      </div>
    </div>
  );
}
