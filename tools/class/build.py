"""주차별 수업자료 생성기 — curriculum/wNN.json → PDF 묶음

사용:  python tools/class/build.py 1  [출력 폴더]
출력:  강사진행표 · 화면자료(월·수·금, 16:9) · 학생워크시트 · 숙제 · 정답해설 · 채널예습글.txt · 12주_커리큘럼
PDF 변환은 설치된 Chrome/Edge(headless)를 씀. 글꼴: Noto Sans KR(Google Fonts) → 없으면 맑은 고딕.
"""
import html, json, os, subprocess, sys, pathlib, shutil

ROOT = pathlib.Path(__file__).resolve().parents[2]
CUR = ROOT / "curriculum"
E = html.escape
NAVY, RED, BLUE = "#222260", "#e0313f", "#2f6fe0"
CIRCLED = "①②③④"

FONT = '<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap" rel="stylesheet">'
BASE = f"""
* {{ box-sizing: border-box; }}
body {{ margin: 0; font-family: 'Noto Sans KR', 'Malgun Gothic', sans-serif; color: #1c1c3a; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.br {{ white-space: pre-line; }}
"""

def br(s: str) -> str:
    return E(s).replace("\n", "<br>")

def mark(s: str) -> str:
    """[밑줄] → <u>, ( ) → 빈칸, ㉠㉡ 강조"""
    t = br(s)
    t = t.replace("[", '<u class="ul">').replace("]", "</u>")
    t = t.replace("( )", '<span class="blank">(　　　　)</span>')
    for k in ("㉠", "㉡"):
        t = t.replace(f"( {k} )", f'<span class="blank">( {k} )</span>')
    return t

# ───────── 그래프 (SVG) ─────────
def graph_svg(g: dict, w=300, h=190, fs=12) -> str:
    vals, labels = g["values"], g["labels"]
    top, bottom, left, right = 34, 34, 14, 14
    pw, ph = w - left - right, h - top - bottom
    vmax = max(vals) * 1.15
    out = [f'<svg viewBox="0 0 {w} {h}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Noto Sans KR, Malgun Gothic, sans-serif">',
           f'<text x="{w/2}" y="18" text-anchor="middle" font-size="{fs+1}" font-weight="700" fill="#1c1c3a">{E(g["title"])}</text>',
           f'<line x1="{left}" y1="{top+ph}" x2="{w-right}" y2="{top+ph}" stroke="#9aa3c7" stroke-width="1.5"/>']
    n = len(vals)
    if g["type"] == "bar":
        slot = pw / n
        bw = slot * 0.5
        for i, (v, lab) in enumerate(zip(vals, labels)):
            bh = ph * v / vmax
            x = left + slot * i + (slot - bw) / 2
            y = top + ph - bh
            out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="3" fill="{BLUE}"/>')
            out.append(f'<text x="{x+bw/2:.1f}" y="{y-5:.1f}" text-anchor="middle" font-size="{fs}" font-weight="700" fill="#1c1c3a">{v}</text>')
            out.append(f'<text x="{x+bw/2:.1f}" y="{top+ph+17:.1f}" text-anchor="middle" font-size="{fs}" fill="#44486a">{E(lab)}</text>')
    else:
        slot = pw / (n - 1) if n > 1 else pw
        pts = []
        vmin = 0
        for i, (v, lab) in enumerate(zip(vals, labels)):
            x = left + 16 + (pw - 32) * i / (n - 1)
            y = top + ph - ph * (v - vmin) / vmax
            pts.append((x, y, v, lab))
        out.append('<polyline fill="none" stroke="%s" stroke-width="3" points="%s"/>' % (RED, " ".join(f"{x:.1f},{y:.1f}" for x, y, _, _ in pts)))
        for x, y, v, lab in pts:
            out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4.5" fill="{RED}"/>')
            out.append(f'<text x="{x:.1f}" y="{y-9:.1f}" text-anchor="middle" font-size="{fs}" font-weight="700" fill="#1c1c3a">{v}</text>')
            out.append(f'<text x="{x:.1f}" y="{top+ph+17:.1f}" text-anchor="middle" font-size="{fs}" fill="#44486a">{E(lab)}</text>')
    out.append(f'<text x="{w-right}" y="{h-2}" text-anchor="end" font-size="11" fill="#6b7092">(단위: {E(g["unit"])})</text>')
    out.append("</svg>")
    return "".join(out)

# ───────── 문제 HTML (워크시트·화면 공용) ─────────
KIND = {"scene": "듣기 1~2형 · 알맞은 그림(장면) 고르기", "graph": "듣기 3형 · 알맞은 그래프 고르기",
        "blank": "읽기 1~2형 · 빈칸에 알맞은 것", "similar": "읽기 3~4형 · 밑줄 친 부분과 의미가 비슷한 것",
        "write51": "쓰기 51번 · ㉠과 ㉡에 알맞은 말을 각각 한 문장으로"}

def q_body(q: dict, script=False, fs=12) -> str:
    k = q["kind"]
    parts = []
    if k in ("scene", "graph"):
        parts.append('<p class="listen">🎧 잘 듣고 고르십시오. (2번 들려줍니다)</p>')
        if script:
            parts.append(f'<div class="script">{br(q["script"])}</div>')
    if k in ("blank", "similar"):
        parts.append(f'<p class="stem">{mark(q["stem"])}</p>')
    if k == "write51":
        parts.append(f'<div class="notice"><div class="nt">{E(q["title"])}</div><div>{mark(q["text"])}</div></div>')
        return "".join(parts)
    if k == "graph":
        parts.append('<div class="graphs">' + "".join(
            f'<div class="gopt"><span class="gn">{CIRCLED[i]}</span>{graph_svg(g, fs=fs)}</div>' for i, g in enumerate(q["graphs"])) + "</div>")
    else:
        cls = "opts long" if k == "scene" else "opts"
        parts.append(f'<ol class="{cls}">' + "".join(f'<li><span>{CIRCLED[i]}</span> {E(o)}</li>' for i, o in enumerate(q["options"])) + "</ol>")
    return "".join(parts)

def answer_text(q: dict) -> str:
    if q["kind"] == "write51":
        return " / ".join(f'{k} {" · ".join(v)}' for k, v in q["answers"].items())
    if q["kind"] == "graph":
        return CIRCLED[q["answer"] - 1]
    return f'{CIRCLED[q["answer"] - 1]} {q["options"][q["answer"] - 1]}'

def ans_html(q: dict) -> str:
    if q["kind"] == "write51":
        return "".join(f'<div class="w51">{k} {E(" / ".join(v))}</div>' for k, v in q["answers"].items())
    return E(answer_text(q))

# ───────── A4 문서 공통 ─────────
A4_CSS = BASE + f"""
@page {{ size: A4; margin: 15mm 14mm 16mm; }}
body {{ font-size: 10.5pt; line-height: 1.65; }}
.cover {{ height: 262mm; display: flex; flex-direction: column; justify-content: space-between; background: {NAVY}; color: #fff; padding: 22mm 18mm; border-radius: 5mm; page-break-after: always; }}
.cover .brand {{ font-weight: 900; font-size: 14pt; }}
.cover .brand i {{ display:inline-block; width:10px; height:10px; border-radius:50%; margin-right:4px; }}
.cover h1 {{ font-size: 34pt; line-height: 1.2; margin: 0; font-weight: 900; }}
.cover .kicker {{ color: #8fb4ff; font-weight: 700; font-size: 13pt; margin-bottom: 6mm; }}
.cover .sub {{ color: #c3ccf5; font-size: 12pt; margin-top: 6mm; }}
.cover .foot {{ display: flex; justify-content: space-between; color: #c3ccf5; font-weight: 700; }}
h2 {{ font-size: 16pt; font-weight: 900; color: {NAVY}; margin: 0 0 3mm; padding-bottom: 2mm; border-bottom: 2.5px solid {RED}; }}
h3 {{ font-size: 12pt; color: {BLUE}; margin: 6mm 0 2mm; }}
.sec {{ page-break-before: always; }}
.meta {{ color: #555a7a; font-size: 10pt; margin-bottom: 4mm; }}
table {{ width: 100%; border-collapse: collapse; margin: 2mm 0 4mm; }}
th, td {{ border-bottom: 1px solid #d9ddee; padding: 2mm 2.5mm; text-align: left; vertical-align: top; }}
th {{ background: #f2f4fb; color: {NAVY}; font-size: 9.5pt; }}
td.t {{ white-space: nowrap; font-weight: 700; color: {NAVY}; width: 18mm; }}
.q {{ break-inside: avoid; margin: 0 0 6mm; }}
.qh {{ display: flex; align-items: baseline; gap: 3mm; margin-bottom: 1.5mm; }}
.qn {{ background: {NAVY}; color: #fff; font-weight: 900; border-radius: 4px; padding: 0 2.5mm; font-size: 10pt; }}
.qk {{ color: {RED}; font-weight: 700; font-size: 9.5pt; }}
.listen {{ margin: 0 0 1.5mm; color: #44486a; font-size: 9.5pt; }}
.stem {{ font-size: 11.5pt; margin: 0 0 2mm; }}
.ul {{ text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 3px; font-weight: 700; }}
.blank {{ color: {BLUE}; font-weight: 900; }}
.opts {{ list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 1mm 6mm; }}
.opts.long {{ grid-template-columns: 1fr; }}
.opts span {{ font-weight: 700; color: {NAVY}; }}
.graphs {{ display: grid; grid-template-columns: 1fr 1fr; gap: 3mm 6mm; }}
.gopt {{ border: 1px solid #d9ddee; border-radius: 3mm; padding: 2mm 3mm 1mm; position: relative; }}
.gn {{ position: absolute; left: 3mm; top: 1.5mm; font-weight: 900; color: {NAVY}; font-size: 12pt; }}
.notice {{ border: 1.5px solid #c9d2f0; border-radius: 3mm; padding: 3mm 4mm; line-height: 1.9; }}
.nt {{ font-weight: 900; text-align: center; margin-bottom: 1mm; }}
.lines div {{ border-bottom: 1px solid #b9bfd6; height: 9mm; padding-top: 2.5mm; color: #8a90ad; font-weight: 700; }}
.ansbox {{ margin-top: 2mm; color: #8a90ad; font-size: 9.5pt; }}
.script {{ background: #f6f7fc; border-left: 3px solid {BLUE}; padding: 2mm 3mm; margin: 1mm 0 2mm; font-size: 10pt; }}
.key {{ background: #fff6f6; border-radius: 2mm; padding: 2mm 3mm; margin-top: 1.5mm; font-size: 10pt; }}
.key b {{ color: {RED}; }}
.goal li {{ margin: 0.5mm 0; }}
.tip {{ background: #f2f5ff; border-radius: 3mm; padding: 3mm 4mm; font-size: 10pt; }}
.uz {{ color: #6b7092; font-size: 9.5pt; }}
.small {{ font-size: 9pt; color: #6b7092; }}
"""

def a4(title: str, body: str) -> str:
    return f'<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>{E(title)}</title>{FONT}<style>{A4_CSS}</style></head><body>{body}</body></html>'

def cover(kicker: str, title: str, sub: str, wk: dict) -> str:
    return (f'<div class="cover"><div class="brand"><i style="background:{RED}"></i><i style="background:{BLUE};margin-left:-7px"></i> STORY Korean</div>'
            f'<div><div class="kicker">{E(kicker)}</div><h1>{br(title)}</h1><div class="sub">{E(sub)}</div></div>'
            f'<div class="foot"><span>TOPIK II 실전반 · {wk["week"]}주차</span><span>@storytopik</span></div></div>')

def qblock(q: dict, n: int, script=False, key=False, lines=True) -> str:
    out = [f'<div class="q"><div class="qh"><span class="qn">{n}</span><span class="qk">{E(KIND[q["kind"]])}</span></div>', q_body(q, script)]
    if q["kind"] == "write51" and lines and not key:
        out.append('<div class="lines"><div>㉠</div><div>㉡</div></div>')
    if key:
        out.append(f'<div class="key"><b>정답</b> {E(answer_text(q))}<br>{E(q["why"])}</div>')
    out.append("</div>")
    return "".join(out)

# ───────── 1. 강사 진행표 ─────────
def teacher(wk, Q):
    body = [cover("강사용 진행표", f"{wk['week']}주차\n{wk['title']}", " · ".join(wk["range"].values()), wk)]
    tip = ('<div class="tip"><b>사용법</b> — 왼쪽 시간대로 진행합니다. 듣기 변형 문제는 아래 대본을 강사가 두 역할로 2번 읽어 줍니다. '
                '기출은 topik.go.kr 공개본을 화면 공유로만 쓰고(출처 표기), 학생 배포 자료에는 넣지 않습니다. '
                '<span class="uz">현지인 강사용 우즈벡어 칸은 다음 판에서 채웁니다.</span></div>')
    for i, s in enumerate(wk["sessions"]):
        body.append(f'<div class="{"" if i == 0 else "sec"}">' + (tip if i == 0 else "") + f'<h2 style="margin-top:6mm">{s["day"]}요일 · {E(s["title"])}</h2><div class="meta">120분 (휴식 10분) · Zoom 녹화 켜기 → 끝나면 반 채널에 녹화본 올리기</div>')
        body.append('<h3>수업 목표</h3><ul class="goal">' + "".join(f"<li>{E(g)}</li>" for g in s["goals"]) + "</ul>")
        body.append('<h3>진행 순서</h3><table><tr><th>분</th><th>활동</th><th>진행 방법</th></tr>' +
                    "".join(f'<tr><td class="t">{E(r["t"])}</td><td><b>{E(r["what"])}</b></td><td>{E(r["how"])}</td></tr>' for r in s["timeline"]) + "</table>")
        body.append('<h3>복습 퀴즈 (채널 예습 글)</h3><table><tr><th>질문</th><th>답</th></tr>' +
                    "".join(f'<tr><td>{E(r["q"])}</td><td>{E(r["a"])}</td></tr>' for r in s["review"]) + "</table>")
        refs = [sl["ref"] for sl in s["slides"] if sl["type"] == "past"]
        if refs:
            body.append("<h3>기출 해설 (화면 공유와 함께)</h3>")
            for r in refs:
                p = wk["past"][r]
                body.append(f'<div class="q"><b>{E(p["ref"])}</b> — 정답 {E(p["answer"])}<div class="script">{br(p["script"])}</div><div class="key">{E(p["point"])}</div></div>')
        body.append("<h3>문제 · 대본 · 정답</h3>")
        for n, qid in enumerate(s["worksheet"], 1):
            body.append(qblock(Q[qid], n, script=True, key=True))
        body.append("</div>")
    hw = wk["homework"]
    body.append('<div class="sec"><h2>숙제 · 강사 메모</h2><ul>' + "".join(f"<li>{E(t)}</li>" for t in hw["tasks"]) + f'</ul><div class="tip">{E(hw["teacher_note"])}</div></div>')
    return a4(f"W{wk['week']:02d} 강사진행표", "".join(body))

# ───────── 2. 학생 워크시트 ─────────
def worksheet(wk, Q):
    body = [cover("학생 워크시트 · O‘quvchi daftari", f"{wk['week']}주차\n{wk['title']}", wk.get("title_uz", ""), wk)]
    for s in wk["sessions"]:
        body.append(f'<div class="sec"><h2>{s["day"]}요일 · {E(s["title"])}</h2><div class="meta">이름: ______________________　　점수: ______ / {len(s["worksheet"])}</div>')
        for n, qid in enumerate(s["worksheet"], 1):
            body.append(qblock(Q[qid], n))
        body.append("</div>")
    body.append('<div class="sec"><h2>이번 주 어휘 · Bu haftaning so‘zlari</h2><table><tr><th>단어</th><th>뜻 (uz)</th><th>예문</th></tr>' +
                "".join(f'<tr><td><b>{E(v["ko"])}</b></td><td class="uz">{E(v["uz"])}</td><td>{E(v["ex"])}</td></tr>' for v in wk["vocab"]) + "</table>")
    body.append('<h2 style="margin-top:8mm">이번 주 문법 · Grammatika</h2><table><tr><th>문법</th><th>뜻</th><th>예문</th></tr>' +
                "".join(f'<tr><td><b>{E(g["form"])}</b></td><td>{E(g["ko"])}<div class="uz">{E(g["uz"])}</div></td><td>{E(g["ex"])}</td></tr>' for g in wk["grammar"]) + "</table>")
    body.append('<p class="small">이 워크시트의 문제는 STORY Korean이 직접 만든 연습 문제입니다. 무단 복제·배포를 금합니다.</p></div>')
    return a4(f"W{wk['week']:02d} 학생워크시트", "".join(body))

# ───────── 3. 숙제 ─────────
def homework(wk, Q):
    hw = wk["homework"]
    body = [f'<h2>{wk["week"]}주차 숙제 · Uyga vazifa</h2><div class="meta">STORY Korean · TOPIK II 실전반</div>',
            "<h3>할 일</h3><ol>" + "".join(f"<li>{E(t)}</li>" for t in hw["tasks"]) + "</ol>",
            '<h3>쓰기 51번 연습</h3><p class="small">문체에 주의하십시오: 글이 -습니다체이면 답도 -습니다체로 씁니다.</p>']
    for n, qid in enumerate(hw["items"], 1):
        body.append(qblock(Q[qid], n))
    return a4(f"W{wk['week']:02d} 숙제", "".join(body))

# ───────── 4. 정답·해설 ─────────
def answers(wk, Q):
    body = [f'<h2>{wk["week"]}주차 정답·해설</h2><div class="meta">수업 후 / 숙제 마감 후 학생에게 공개</div>']
    for s in wk["sessions"]:
        body.append(f'<h3>{s["day"]}요일 · {E(s["title"])}</h3><table><tr><th>번호</th><th>정답</th><th>해설</th></tr>' +
                    "".join(f'<tr><td class="t">{n}</td><td><b>{E(answer_text(Q[q]))}</b></td><td>{E(Q[q]["why"])}</td></tr>' for n, q in enumerate(s["worksheet"], 1)) + "</table>")
    body.append('<h3>숙제 (쓰기 51)</h3><table><tr><th>번호</th><th>모범 답안</th><th>해설</th></tr>' +
                "".join(f'<tr><td class="t">{n}</td><td><b>{E(answer_text(Q[q]))}</b></td><td>{E(Q[q]["why"])}</td></tr>' for n, q in enumerate(wk["homework"]["items"], 1)) + "</table>")
    return a4(f"W{wk['week']:02d} 정답해설", "".join(body))

# ───────── 5. 12주 계획표 ─────────
def plan_doc(plan):
    rows = "".join(f'<tr><td class="t">{w["w"]}주</td><td>{E(w["listening"])}</td><td>{E(w["reading"])}</td><td>{E(w["writing"])}</td><td>{E(w["check"])}</td></tr>' for w in plan["weeks"])
    body = (f'<h2>{E(plan["course"])} · 12주 교습과정</h2>'
            f'<div class="meta">주 {plan["per_week"]}회 · 회당 {plan["minutes"]}분 · Zoom 실시간 수업(녹화본 제공) · 총 {plan["weeks_total"] * plan["per_week"]}회 {plan["weeks_total"] * plan["per_week"] * plan["minutes"] // 60}시간</div>'
            f'<table><tr><th>주</th><th>듣기 (월)</th><th>읽기 (수)</th><th>쓰기 (금)</th><th>점검</th></tr>{rows}</table>'
            f'<div class="tip">{E(plan["note"])}</div>')
    return a4("12주 커리큘럼", body)

# ───────── 6. 화면 자료 (16:9) ─────────
SLIDE_CSS = BASE + f"""
@page {{ size: 1280px 720px; margin: 0; }}
.s {{ width: 1280px; height: 720px; padding: 56px 72px; page-break-after: always; position: relative; overflow: hidden; display: flex; flex-direction: column; }}
.s .ft {{ position: absolute; left: 72px; right: 72px; bottom: 26px; display: flex; justify-content: space-between; color: #8a90ad; font-size: 16px; font-weight: 700; }}
.s h2 {{ font-size: 40px; font-weight: 900; color: {NAVY}; margin: 0 0 28px; }}
.s h2 small {{ display: block; font-size: 20px; color: {RED}; font-weight: 700; margin-bottom: 6px; }}
.s ul.b {{ margin: 0; padding: 0; list-style: none; font-size: 30px; line-height: 1.55; }}
.s ul.b li {{ padding-left: 28px; position: relative; margin-bottom: 14px; }}
.s ul.b li:before {{ content: ""; position: absolute; left: 0; top: 18px; width: 12px; height: 12px; border-radius: 50%; background: {BLUE}; }}
.dark {{ background: {NAVY}; color: #fff; }}
.dark h1 {{ font-size: 72px; line-height: 1.15; margin: 0; font-weight: 900; }}
.dark .k {{ color: #8fb4ff; font-size: 26px; font-weight: 700; margin-bottom: 18px; }}
.dark .sub {{ color: #c3ccf5; font-size: 26px; margin-top: 26px; }}
.dark .ft {{ color: #8fb4ff; }}
.center {{ justify-content: center; }}
.stem {{ font-size: 34px; line-height: 1.6; margin: 0 0 24px; }}
.ul {{ text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 6px; font-weight: 700; }}
.blank {{ color: {BLUE}; font-weight: 900; }}
.listen {{ font-size: 22px; color: #44486a; margin: 0 0 18px; }}
.opts {{ list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 14px 40px; font-size: 30px; }}
.opts.long {{ grid-template-columns: 1fr; font-size: 26px; gap: 12px; }}
.opts span {{ font-weight: 900; color: {NAVY}; }}
.graphs {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-top: 8px; }}
.gopt {{ border: 2px solid #d9ddee; border-radius: 14px; padding: 30px 8px 4px; position: relative; }}
.gn {{ position: absolute; left: 12px; top: 4px; font-weight: 900; color: {NAVY}; font-size: 24px; }}
.notice {{ border: 2px solid #c9d2f0; border-radius: 16px; padding: 22px 30px; font-size: 25px; line-height: 1.75; }}
.nt {{ font-weight: 900; text-align: center; margin-bottom: 6px; }}
.ans {{ font-size: 44px; font-weight: 900; color: {RED}; margin-bottom: 18px; }}
.why {{ font-size: 28px; line-height: 1.6; }}
.w51 {{ font-size: 34px; margin-bottom: 8px; }}
.script {{ font-size: 24px; line-height: 1.7; background: #f6f7fc; border-left: 6px solid {BLUE}; padding: 14px 22px; margin: 0 0 20px; }}
table.v {{ border-collapse: collapse; width: 100%; font-size: 21px; }}
table.v td {{ border-bottom: 1px solid #e3e6f2; padding: 7px 10px; }}
table.v td.ko {{ font-weight: 700; color: {NAVY}; width: 28%; }}
table.v td.uz {{ color: #6b7092; }}
.cols {{ columns: 2; column-gap: 48px; }}
table.p {{ border-collapse: collapse; width: 100%; font-size: 24px; }}
table.p td {{ border-bottom: 1px solid #e3e6f2; padding: 11px 12px; }}
table.p td:first-child {{ font-weight: 700; color: {NAVY}; }}
table.plan {{ border-collapse: collapse; width: 100%; font-size: 17px; }}
table.plan td, table.plan th {{ border-bottom: 1px solid #e3e6f2; padding: 5px 8px; text-align: left; }}
table.plan th {{ color: {NAVY}; }}
.qa {{ font-size: 30px; line-height: 1.5; }}
.qa li {{ margin-bottom: 18px; }}
"""

def slides(wk, s, Q, plan, idx_total):
    pages = []
    n = 0
    def page(inner, cls=""):
        pages.append(f'<section class="s {cls}">{inner}<div class="ft"><span>STORY Korean · TOPIK II 실전반</span><span>{wk["week"]}주차 {s["day"]}요일</span></div></section>')
    for sl in s["slides"]:
        t = sl["type"]
        if t == "title":
            page(f'<div class="k">{wk["week"]}주차 · {s["day"]}요일 · {s["focus"]}</div><h1>{E(s["title"])}</h1>'
                 f'<div class="sub">{" · ".join(E(g) for g in s["goals"][:1])}</div>', "dark center")
        elif t == "plan":
            rows = "".join(f'<tr><td>{w["w"]}주</td><td>{E(w["listening"])}</td><td>{E(w["reading"])}</td><td>{E(w["writing"])}</td></tr>' for w in plan["weeks"])
            page(f'<h2><small>12주 계획</small>무엇을 배우나요?</h2><table class="plan"><tr><th>주</th><th>듣기</th><th>읽기</th><th>쓰기</th></tr>{rows}</table>')
        elif t in ("bullets", "share", "test"):
            page(f'<h2>{E(sl["h"])}</h2><ul class="b">' + "".join(f"<li>{E(i)}</li>" for i in sl["items"]) + "</ul>")
        elif t == "review":
            page('<h2><small>지난주 채널 예습 글</small>복습 퀴즈</h2><ol class="qa">' + "".join(f'<li>{E(r["q"])}</li>' for r in s["review"]) + "</ol>")
        elif t == "past":
            p = wk["past"][sl["ref"]]
            page(f'<h2><small>기출 · 출처: 국립국제교육원 TOPIK</small>{E(p["ref"])}</h2><div class="script">{br(p["script"])}</div>'
                 f'<div class="ans">정답 {E(p["answer"])}</div><div class="why">{E(p["point"])}</div>')
        elif t == "break":
            page('<h1>휴식 10분</h1><div class="sub">Tanaffus · 10 daqiqa</div>', "dark center")
        elif t == "q":
            q = Q[sl["id"]]
            n += 1
            page(f'<h2><small>{E(KIND[q["kind"]])}</small>문제 {n}</h2>{q_body(q, fs=17)}')
            extra = f'<div class="script">{br(q["script"])}</div>' if q["kind"] in ("scene", "graph") else ""
            page(f'<h2><small>문제 {n} · 정답</small>정답과 풀이</h2>{extra}<div class="ans">{ans_html(q)}</div><div class="why">{E(q["why"])}</div>')
        elif t == "vocab":
            rows = "".join(f'<tr><td class="ko">{E(v["ko"])}</td><td class="uz">{E(v["uz"])}</td></tr>' for v in wk["vocab"][sl["from"]:sl["to"]])
            page(f'<h2><small>워크시트 마지막 장</small>이번 주 어휘</h2><div class="cols"><table class="v">{rows}</table></div>')
        elif t == "pairs":
            rows = "".join(f'<tr><td>{E(g["form"])}</td><td>{E(g["ko"])}</td></tr>' for g in wk["grammar"][sl["from"]:sl["to"]])
            page(f'<h2>{E(sl["h"])}</h2><table class="p">{rows}</table>')
        elif t == "homework":
            page('<h2><small>Uyga vazifa</small>숙제</h2><ul class="b">' + "".join(f"<li>{E(x)}</li>" for x in wk["homework"]["tasks"]) + "</ul>")
        elif t == "next":
            nx = wk["next"]
            page(f'<h2><small>다음 주 예고</small>{wk["week"] + 1}주차</h2><ul class="b"><li>{E(nx["listening"])}</li><li>{E(nx["reading"])}</li><li>{E(nx["writing"])}</li>'
                 '<li>채널 @storytopik 예습 글을 꼭 읽고 오세요</li></ul>')
    return f'<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>화면자료</title>{FONT}<style>{SLIDE_CSS}</style></head><body>{"".join(pages)}</body></html>', len(pages)

# ───────── PDF 변환 ─────────
def find_browser():
    for p in [r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
              shutil.which("chrome") or "", shutil.which("chromium") or "", shutil.which("google-chrome") or ""]:
        if p and os.path.exists(p):
            return p
    sys.exit("Chrome/Edge를 찾지 못했습니다")

def to_pdf(browser, html_path: pathlib.Path, pdf_path: pathlib.Path):
    subprocess.run([browser, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=15000",
                    f"--print-to-pdf={pdf_path}", html_path.as_uri()], check=True, capture_output=True, timeout=180)

def main():
    week = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    wk = json.loads((CUR / f"w{week:02d}.json").read_text(encoding="utf-8"))
    plan = json.loads((CUR / "plan.json").read_text(encoding="utf-8"))
    out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "curriculum" / "out" / f"W{week:02d}"
    html_dir = out / "_html"
    html_dir.mkdir(parents=True, exist_ok=True)
    Q = {q["id"]: q for q in wk["questions"]}
    # 참조 검사
    for s in wk["sessions"]:
        for qid in s["worksheet"] + [sl["id"] for sl in s["slides"] if sl["type"] == "q"]:
            assert qid in Q, f"없는 문제 {qid}"
        for sl in s["slides"]:
            if sl["type"] == "past":
                assert sl["ref"] in wk["past"], sl["ref"]
    W = f"W{week:02d}"
    docs = {f"{W}_강사진행표": teacher(wk, Q), f"{W}_학생워크시트": worksheet(wk, Q),
            f"{W}_숙제": homework(wk, Q), f"{W}_정답해설": answers(wk, Q), "12주_커리큘럼": plan_doc(plan)}
    for s in wk["sessions"]:
        h, cnt = slides(wk, s, Q, plan, 0)
        docs[f"{W}_화면자료_{s['day']}"] = h
        print(f"  화면자료 {s['day']}: {cnt}장")
    browser = find_browser()
    for name, h in docs.items():
        hp = html_dir / f"{name}.html"
        hp.write_text(h, encoding="utf-8")
        to_pdf(browser, hp, out / f"{name}.pdf")
        print("  ✔", name + ".pdf")
    days = {"월": "dushanba", "화": "seshanba", "수": "chorshanba", "목": "payshanba", "금": "juma", "토": "shanba"}
    (out / f"{W}_채널예습글.txt").write_text(
        "\n\n".join(f"===== {c['day']}요일 ({days[c['day']]}) · #{c['tag']} · {c['title']} =====\n{c['text']}" for c in wk["channel"]), encoding="utf-8")
    print("  ✔", f"{W}_채널예습글.txt")
    print("출력:", out)

if __name__ == "__main__":
    main()
