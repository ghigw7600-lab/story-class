"use client";
import { useEffect, useRef } from "react";
import type { Lesson, LessonEvent } from "@/lib/lesson";
import "./lesson-player.css";

// AI 판서 강의 플레이어 (2026-12-10, 시안 index.html 에서 옮김)
// 원칙: 화면 변화는 오직 audio.currentTime 으로만 결정한다(타이머 추측 없음).
// 클래스 이름은 lp- 로 시작 — 앱(globals.css)의 .btn 같은 이름과 섞이지 않게.

type Lang = "ko" | "uz";
const T = {
  ko: {
    reviewed: "원장 검수", start: "수업 시작", resume: "이어서 보기", fromStart: "처음부터 보기", at: (s: string) => `${s}부터 이어서 시작해요`, loading: "수업 불러오는 중…",
    error: "음성을 불러오지 못했어요. 인터넷을 확인하고 다시 시도하세요.", retry: "다시 시도", quiz: "문제",
    end: "수업 끝", replay: "다시 보기", hint: "한국어 문장과 우즈벡어 설명이 여기에 나옵니다.",
    play: "재생", pause: "일시정지", back: "10초 뒤로", fwd: "10초 앞으로", speed: "속도", track: "수업 시간",
    right: "정답!", wrong: "아쉬워요. 문장 끝을 다시 보세요.",
    meta: (s: number, c: number) => (s >= 90 ? `${Math.round(s / 60)}분` : `${s}초`) + ` · 챕터 ${c}개`,
  },
  uz: {
    reviewed: "Direktor tekshirgan", start: "Darsni boshlash", resume: "Davom etish", fromStart: "Boshidan koʻrish", at: (s: string) => `${s} dan davom etadi`, loading: "Dars yuklanmoqda…",
    error: "Ovoz yuklanmadi. Internetni tekshirib, qayta urinib koʻring.", retry: "Qayta urinish", quiz: "Savol",
    end: "Dars tugadi", replay: "Qayta koʻrish", hint: "Koreyscha gap va oʻzbekcha izoh shu yerda chiqadi.",
    play: "Boshlash", pause: "Pauza", back: "10 soniya orqaga", fwd: "10 soniya oldinga", speed: "Tezlik", track: "Dars vaqti",
    right: "Toʻgʻri!", wrong: "Afsus. Gap oxiriga yana bir qarang.",
    meta: (s: number, c: number) => (s >= 90 ? `${Math.round(s / 60)} daqiqa` : `${s} soniya`) + ` · ${c} bob`,
  },
};

const fmt = (s: number) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export default function LessonPlayer({ lesson: L, lang, resumeAt = 0, endTitle, endSub, endCta, note, compact, preview, onEnd, onProgress }: {
  lesson: Lesson; lang: Lang;
  resumeAt?: number; // 서버에 저장된 들은 위치(초) — 이 기기에 기록이 없을 때 이어보기 기준
  endTitle?: string; endSub?: string; endCta?: { href: string; label: string };
  note?: string; // 플레이어 아래 한 줄 (음성 안내 등)
  preview?: { ch: number; t: number }; // 재생 전 칠판에 미리 그려 둘 장면 (공개 홈: 실제 판서가 첫 화면에 보이게, 12-12)
  compact?: boolean; // 공개 홈: 재생 전에는 칠판 + 큰 재생 버튼만 (첫 화면에 노선도까지 보이게, 2026-12-12 검수 F1)
  onEnd?: () => void;
  onProgress?: (sec: number) => void; // 들은 위치(초)를 가끔 알려 줌 — 서버 진도 저장용
}) {
  const t = T[lang];
  const root = useRef<HTMLDivElement>(null);
  const cb = useRef({ onEnd, onProgress });
  cb.current = { onEnd, onProgress };

  useEffect(() => {
    const box = root.current!;
    const q = <E extends HTMLElement = HTMLElement>(c: string) => box.querySelector<E>(`[data-r="${c}"]`)!;
    const lines = q("lines"), laser = q("laser"), board = q("board");
    const audio = new Audio(); audio.preload = "auto"; audio.preservesPitch = true;
    const speeds = [1, 1.25, 0.75];
    let ch = 0, idx = 0, sp = 0, raf = 0, lastSave = 0, laserT = 0, lastSend = 0, maxG = 0;
    let curSub: Extract<LessonEvent, { type: "subtitle" }> | null = null;
    const quizDone = new Set<string>();
    const starts: number[] = []; let total = 0;
    L.chapters.forEach((c) => { starts.push(total); total += c.duration; });
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const key = "st-pos-" + L.id;
    // 이어보기: 이 기기의 마지막 위치 → 없으면 서버 기록. 큰 재생 버튼이 바로 그 위치부터 시작.
    let saved: { g: number } | null = null;
    try { saved = JSON.parse(localStorage.getItem(key) || "null"); } catch {}
    const from = saved && saved.g > 2 && saved.g < total - 5 ? saved.g : resumeAt > 2 && resumeAt < total - 5 ? resumeAt : 0;
    let started = false;
    function begin(g: number) { if (g > 0) seek(g); play(); }
    const state = (s: string) => {
      box.dataset.state = s; const pl = s === "playing";
      q("play").setAttribute("aria-label", pl ? t.pause : t.play);
    };

    // 챕터 목록과 진행바 눈금
    const chs = q("chs"), ticks = q("ticks"); chs.innerHTML = ""; ticks.innerHTML = "";
    L.chapters.forEach((c, i) => {
      const li = document.createElement("li");
      li.innerHTML = `<button type="button"><span class="n">${i + 1}</span><span class="t">${esc(c.title[lang])}</span><span class="d">${fmt(c.duration)}</span></button>`;
      li.querySelector("button")!.addEventListener("click", () => { seek(starts[i]); play(); });
      chs.appendChild(li);
      if (i) { const k = document.createElement("div"); k.className = "tick"; k.style.left = (starts[i] / total * 100) + "%"; ticks.appendChild(k); }
    });
    q("tAll").textContent = fmt(total);
    q("track").setAttribute("aria-valuemax", String(Math.round(total)));
    q("startMeta").textContent = t.meta(Math.round(total), L.chapters.length);

    // 판서 한 줄: 나중에 표시될 대상 글자를 미리 span 으로 감싼다
    function writeLine(e: Extract<LessonEvent, { type: "write" }>, animate: boolean) {
      const targets = L.chapters[ch].events
        .filter((x): x is Extract<LessonEvent, { line: string }> => "line" in x && x.line === e.id && !!x.target)
        .map((x) => x.target).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => b.length - a.length);
      let html = "", i = 0; const text = e.text;
      while (i < text.length) {
        const hit = targets.find((x) => text.startsWith(x, i));
        if (hit) { html += `<span class="m" data-t="${esc(hit)}">${esc(hit)}</span>`; i += hit.length; }
        else { html += esc(text[i]); i++; }
      }
      const d = document.createElement("div");
      d.className = "ln " + e.style + (animate && !reduce ? "" : " now"); d.dataset.id = e.id; d.innerHTML = html;
      lines.appendChild(d);
      fit(d);
    }
    // 판서 한 줄은 한 줄로: 폭을 넘으면 글자를 줄임 (휴대폰 '글자 크게' 설정이면 낱말마다 줄이 끊겨 못 읽었음, 2026-12-12)
    function fit(d: HTMLElement) {
      d.style.fontSize = ""; d.style.whiteSpace = "";
      const max = lines.clientWidth; if (!max) return;
      let size = parseFloat(getComputedStyle(d).fontSize);
      while (d.scrollWidth > max && size > 13) { size -= 1; d.style.fontSize = size + "px"; }
      if (d.scrollWidth > max) d.style.whiteSpace = "pre-wrap"; // 그래도 길면 그때만 줄바꿈
    }
    const ro = new ResizeObserver(() => lines.querySelectorAll<HTMLElement>(".ln").forEach(fit));
    ro.observe(lines);
    const findMark = (e: { line: string; target: string }) =>
      lines.querySelector<HTMLElement>(`.ln[data-id="${CSS.escape(e.line)}"] .m[data-t="${CSS.escape(e.target)}"]`);
    function apply(e: LessonEvent, animate: boolean) {
      switch (e.type) {
        case "clear": lines.innerHTML = ""; laser.classList.remove("on"); break;
        case "write": writeLine(e, animate); break;
        case "subtitle": curSub = e; renderSub(); break;
        case "laser": {
          if (!animate) break; const m = findMark(e); if (!m) break;
          const b = board.getBoundingClientRect(), r = m.getBoundingClientRect();
          laser.style.left = (r.left - b.left + r.width / 2) + "px"; laser.style.top = (r.bottom - b.top + 6) + "px";
          laser.classList.add("on"); clearTimeout(laserT); laserT = window.setTimeout(() => laser.classList.remove("on"), 1400); break;
        }
        case "quiz": if (animate && !quizDone.has(ch + ":" + e.t)) openQuiz(e); break;
        default: { const m = findMark(e); if (m) m.classList.add(e.type); }
      }
    }
    function renderSub() {
      q("hint").hidden = !!curSub;
      if (!curSub) { q("subKo").textContent = ""; q("subUz").textContent = ""; return; }
      const s = curSub.ko; let html = "", pos = 0;
      curSub.words.forEach(([tt, c0, n0]) => { const c = Math.max(c0, pos), n = c0 + n0 - c; if (n <= 0) return; /* 숫자 등에서 낱말 위치가 겹치면 겹친 만큼 잘라 같은 글자가 두 번 나오지 않게 (12-15) */ html += esc(s.slice(pos, c)) + `<span class="w" data-t="${tt}">${esc(s.substr(c, n))}</span>`; pos = c + n; });
      q("subKo").innerHTML = html + esc(s.slice(pos));
      q("subUz").textContent = curSub.uz;
    }
    function karaoke(now: number) {
      const ws = q("subKo").querySelectorAll<HTMLElement>(".w"); let cur = -1;
      ws.forEach((w, i) => { const on = +w.dataset.t! <= now; w.classList.toggle("on", on); if (on) cur = i; });
      ws.forEach((w, i) => w.classList.toggle("cur", i === cur && now < +w.dataset.t! + 0.9));
    }
    // 현재 위치까지의 장면을 애니메이션 없이 다시 그린다 (되감기·이어보기·챕터 이동)
    function rebuild(now: number) {
      lines.innerHTML = ""; curSub = null; idx = 0;
      const ev = L.chapters[ch].events;
      while (idx < ev.length && ev[idx].t <= now) { apply(ev[idx], false); idx++; }
      renderSub(); karaoke(now);
    }
    function tick() {
      const now = audio.currentTime, ev = L.chapters[ch].events;
      while (idx < ev.length && ev[idx].t <= now) { const e = ev[idx++]; apply(e, true); if (e.type === "quiz" && box.dataset.state === "quiz") break; }
      karaoke(now); paintBar(starts[ch] + now);
      if (Date.now() - lastSave > 2000) { lastSave = Date.now(); try { localStorage.setItem(key, JSON.stringify({ g: starts[ch] + now })); } catch {} }
      maxG = Math.max(maxG, starts[ch] + now);
      if (Date.now() - lastSend > 15000) { lastSend = Date.now(); cb.current.onProgress?.(Math.round(maxG)); }
      if (!audio.paused) raf = requestAnimationFrame(tick);
    }
    function paintBar(g: number) {
      const p = Math.min(1, g / total) * 100;
      q("fill").style.width = p + "%"; q("knob").style.left = p + "%";
      q("tNow").textContent = fmt(g); q("track").setAttribute("aria-valuenow", String(Math.round(g)));
      chs.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-current", String(i === ch)));
    }
    function load(i: number) {
      if (ch === i && audio.getAttribute("src")) return;
      ch = i; audio.src = L.chapters[i].audio;
      if (L.chapters[i + 1]) { const pre = new Audio(); pre.preload = "auto"; pre.src = L.chapters[i + 1].audio; }
    }
    function seek(g: number) {
      g = Math.max(0, Math.min(total - 0.05, g));
      let i = starts.length - 1; while (i > 0 && starts[i] > g) i--;
      const local = g - starts[i];
      load(i);
      const go = () => { audio.currentTime = local; rebuild(local); paintBar(g); };
      if (audio.readyState >= 1) go(); else audio.addEventListener("loadedmetadata", go, { once: true });
      if (audio.paused && box.dataset.state === "ended") state("paused");
    }
    async function play() {
      if (!audio.getAttribute("src")) { load(0); rebuild(0); }
      if (box.dataset.state === "ended") seek(0);
      started = true; state("loading");
      try { audio.playbackRate = speeds[sp]; await audio.play(); state("playing"); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
      catch (err) { if ((err as Error).name !== "AbortError") state("error"); }
    }
    // 지금 위치를 이 기기에 저장 (멈춤·페이지 닫힘 때도 — 다시 들어오면 여기서부터)
    function savePos() {
      if (!audio.getAttribute("src") || box.dataset.state === "ended") return;
      try { localStorage.setItem(key, JSON.stringify({ g: starts[ch] + audio.currentTime })); } catch {}
    }
    function pause() { audio.pause(); savePos(); if (box.dataset.state === "playing") state("paused"); if (maxG > 0) cb.current.onProgress?.(Math.round(maxG)); }
    const onHide = () => { savePos(); if (maxG > 0) cb.current.onProgress?.(Math.round(maxG)); };
    const onVis = () => { if (document.visibilityState === "hidden") onHide(); };
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVis);
    audio.addEventListener("waiting", () => { if (!audio.paused) state("loading"); });
    audio.addEventListener("playing", () => state("playing"));
    audio.addEventListener("error", () => { if (audio.getAttribute("src")) state("error"); });
    audio.addEventListener("ended", () => {
      if (ch < L.chapters.length - 1) { load(ch + 1); rebuild(0); window.setTimeout(play, 500); }
      else { state("ended"); try { localStorage.removeItem(key); } catch {} paintBar(total); cb.current.onEnd?.(); }
    });

    // 수업 중 문제: 음성을 멈추고 답을 기다린다
    function openQuiz(e: Extract<LessonEvent, { type: "quiz" }>) {
      audio.pause(); state("quiz");
      const cb = q("choices"); cb.innerHTML = ""; q("quizFb").textContent = "";
      q("quizQ").innerHTML = esc(e.q ?? "").replace(/\[([^\]]+)\]/g, "<u>$1</u>"); // [낱말] = 밑줄 (12-15)
      e.choices.forEach((c, i) => {
        const b = document.createElement("button"); b.type = "button"; b.textContent = c; b.lang = "ko";
        b.addEventListener("click", () => {
          if (i === e.answer) { b.classList.add("ok"); q("quizFb").textContent = t.right; quizDone.add(ch + ":" + e.t); window.setTimeout(play, 900); }
          else { b.classList.add("no"); q("quizFb").textContent = t.wrong; }
        });
        cb.appendChild(b);
      });
      cb.querySelector("button")?.focus();
    }

    // 조작
    const on = (r: string, f: () => void) => q(r).addEventListener("click", f);
    on("play", () => { if (!started) begin(from); else if (audio.paused) play(); else pause(); });
    on("bigPlay", () => begin(from));
    on("retry", () => { const g = starts[ch] + audio.currentTime; audio.removeAttribute("src"); load(ch); seek(g); play(); });
    on("replay", () => { quizDone.clear(); seek(0); play(); });
    const now = () => (audio.getAttribute("src") ? starts[ch] + audio.currentTime : 0);
    on("back", () => seek(now() - 10));
    on("fwd", () => seek(now() + 10));
    // 화면 두 번 톡: 왼쪽 = 10초 뒤로, 오른쪽 = 10초 앞으로 (유튜브식). 안내 표시는 0.6초.
    let lastTap = 0, flashT = 0;
    board.addEventListener("pointerup", (e) => {
      const st = box.dataset.state;
      if (st !== "playing" && st !== "paused") return;
      if ((e.target as HTMLElement).closest("button")) return;
      const t0 = Date.now();
      if (t0 - lastTap > 320) { lastTap = t0; return; }
      lastTap = 0;
      const r = board.getBoundingClientRect(), left = e.clientX - r.left < r.width / 2;
      seek(now() + (left ? -10 : 10));
      const f = q("tap"); f.textContent = left ? "−10" : "+10"; f.dataset.side = left ? "l" : "r"; f.hidden = false;
      clearTimeout(flashT); flashT = window.setTimeout(() => { f.hidden = true; }, 600);
    });
    board.addEventListener("dblclick", (e) => e.preventDefault());
    on("speed", () => { sp = (sp + 1) % speeds.length; audio.playbackRate = speeds[sp]; q("speed").textContent = speeds[sp] + "×"; });
    const tr = q("track");
    const fromX = (x: number) => { const r = tr.getBoundingClientRect(); return (x - r.left) / r.width * total; };
    tr.addEventListener("pointerdown", (e) => { tr.setPointerCapture(e.pointerId); seek(fromX(e.clientX)); });
    tr.addEventListener("pointermove", (e) => { if (tr.hasPointerCapture(e.pointerId)) seek(fromX(e.clientX)); });
    tr.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") seek(starts[ch] + audio.currentTime - 5);
      if (e.key === "ArrowRight") seek(starts[ch] + audio.currentTime + 5);
    });
    // 이어보기: 이 기기의 마지막 위치 → 없으면 서버 기록. 큰 재생 버튼이 바로 그 위치부터 시작.
    if (from > 0) {
      q("bigLabel").textContent = t.resume;
      q("startMeta").textContent = t.at(fmt(from));
      const r = q("resume"); r.hidden = false; r.addEventListener("click", () => begin(0));
      paintBar(from);
    }
    // 재생 전 미리보기: 그 챕터의 그 시점까지 판서를 애니메이션 없이 그려 둠 (이어보기 기록이 있으면 안 함)
    if (preview && from === 0 && L.chapters[preview.ch]) {
      ch = preview.ch; lines.innerHTML = "";
      for (const e of L.chapters[ch].events) { if (e.t > preview.t) break; if (e.type === "write" || e.type === "clear" || e.type === "circle" || e.type === "underline" || e.type === "highlight" || e.type === "strike") apply(e, false); }
      ch = 0; idx = 0;
    }
    state("idle");

    return () => { ro.disconnect(); onHide(); window.removeEventListener("pagehide", onHide); document.removeEventListener("visibilitychange", onVis); cancelAnimationFrame(raf); clearTimeout(laserT); clearTimeout(flashT); audio.pause(); audio.removeAttribute("src"); audio.load(); };
  }, [L, lang, t, resumeAt, preview]);

  return (
    <div className={`lp${compact ? " compact" : ""}`} ref={root} data-state="idle">
      <div className="lp-top">
        <div className="ttl" lang="ko">{L.title.ko}<small lang={lang}>{lang === "uz" ? L.title.uz : L.level}</small></div>
        <span className="lp-badge">{t.reviewed}</span>
      </div>
      <div className="lp-board" data-r="board">
        <div className="lines" data-r="lines" lang="ko" />
        <div className="laser" data-r="laser" aria-hidden="true" />
        <div className="lp-tap" data-r="tap" aria-hidden="true" hidden />
        <div className="ov ov-start">
          <button className="big" data-r="bigPlay" type="button" aria-label={t.play}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          </button>
          <p className="ov-h" data-r="bigLabel">{t.start}</p>
          <p className="meta" data-r="startMeta" />
          <button className="lp-btn text" data-r="resume" type="button" hidden>{t.fromStart}</button>
        </div>
        <div className="ov ov-load" role="status">
          <div className="sk" /><div className="sk s2" />
          <p className="meta">{t.loading}</p>
        </div>
        <div className="ov ov-err" role="alert">
          <p>{t.error}</p>
          <button className="lp-btn line" data-r="retry" type="button">{t.retry}</button>
        </div>
        <div className="ov ov-quiz" role="dialog" aria-label={t.quiz}>
          <p className="meta">{t.quiz}</p>
          <p className="quiz-q" data-r="quizQ" lang="ko" />
          <div className="choices" data-r="choices" />
          <p className="quiz-fb" data-r="quizFb" aria-live="polite" />
        </div>
        <div className="ov ov-end">
          <img src="/brand/logo-v.png" width="480" height="367" alt="Story TOPIK" />
          <p className="ov-h">{endTitle ?? t.end}</p>
          {endSub ? <p className="meta">{endSub}</p> : null}
          <div className="row">
            {endCta ? <a className="lp-btn solid" href={endCta.href}>{endCta.label}</a> : null}
            <button className="lp-btn line" data-r="replay" type="button">{t.replay}</button>
          </div>
        </div>
      </div>
      <div className="lp-subs">
        <p className="hint" data-r="hint">{t.hint}</p>
        <p className="ko" data-r="subKo" lang="ko" />
        <p className="uz" data-r="subUz" lang="uz" />
      </div>
      <div className="lp-bar">
        <div className="track" data-r="track" role="slider" tabIndex={0} aria-label={t.track} aria-valuemin={0} aria-valuemax={0} aria-valuenow={0}>
          <div className="rail" /><div className="fill" data-r="fill" /><div data-r="ticks" /><div className="knob" data-r="knob" />
        </div>
        <div className="times"><span data-r="tNow">0:00</span><span data-r="tAll">0:00</span></div>
      </div>
      <div className="lp-ctrl">
        <button className="ib jump" data-r="back" type="button" aria-label={t.back}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>10
        </button>
        <button className="ib main" data-r="play" type="button" aria-label={t.play}>
          <svg className="ic-play" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          <svg className="ic-pause" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
        </button>
        <button className="ib jump" data-r="fwd" type="button" aria-label={t.fwd}>
          10<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /></svg>
        </button>
        <button className="ib speed" data-r="speed" type="button" aria-label={t.speed}>1×</button>
      </div>
      <ol className="lp-chs" data-r="chs" />
      {note ? <p className="lp-note">{note}</p> : null}
    </div>
  );
}
