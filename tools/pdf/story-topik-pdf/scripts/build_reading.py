#!/usr/bin/env python3
"""Story TOPIK 읽기 자료 PDF 만들기.

사용: python3 build_reading.py 내용.json [출력폴더]
→ 출력폴더/<파일이름>.html 과 .pdf (로고·워터마크·쪽 번호 자동)

내용 JSON 형식은 ../examples/reading01.json 참고.
본문에서 색칠할 말은 {y:명사} {g:동사} {b:형용사·부사} {p:표현·문법} 로 감싼다.
색칠한 말 개수 = vocab 개수 (본문에 나온 순서대로) 이어야 한다.
"""
import base64, html, json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, "..", "assets")
BRAND = json.load(open(os.path.join(ASSETS, "brand.json"), encoding="utf-8"))
E = html.escape
NUM = "①②③④⑤"
CAT = {
    "y": ("명사", "Ot", "#FFE16B"),
    "g": ("동사", "Fe’l", "#9EE68F"),
    "b": ("형용사·부사", "Sifat · ravish", "#8FCBFF"),
    "p": ("표현·문법", "Ibora · grammatika", "#FFA3C4"),
}


def img64(name):
    with open(os.path.join(ASSETS, name), "rb") as f:
        return "data:image/png;base64," + base64.b64encode(f.read()).decode()


def mark(text):
    out, pos = [], 0
    for m in re.finditer(r"\{([ygbp]):([^}]+)\}", text):
        out.append(E(text[pos:m.start()]))
        out.append(f'<span class="hl" style="background:{CAT[m.group(1)][2]}">{E(m.group(2))}</span>')
        pos = m.end()
    out.append(E(text[pos:]))
    return "".join(out)


def check(d):
    marks = [m for p in d["passage"] for m in re.findall(r"\{([ygbp]):([^}]+)\}", p)]
    if len(marks) != len(d["vocab"]):
        sys.exit(f"색칠한 말 {len(marks)}개 ≠ 어휘 {len(d['vocab'])}개 — 맞춰 주세요")
    for (c, w), v in zip(marks, d["vocab"]):
        if c != v["cat"]:
            sys.exit(f"품사 색이 다름: 본문 {w}({c}) ↔ 어휘 {v['word']}({v['cat']})")
    for q in d.get("questions", []):
        if not 1 <= q["ans"] <= len(q["opts"]) or len(q["why"]) != len(q["opts"]):
            sys.exit(f"문제 확인: {q['q']}")


def build_html(d):
    b, c = BRAND, BRAND["colors"]
    legend = "".join(f'<span class="lg"><span class="sw" style="background:{x[2]}"></span>{x[1]} <i>{x[0]}</i></span>' for x in CAT.values())
    passage = "".join(f"<p>{mark(p)}</p>" for p in d["passage"])

    def card(i, v):
        name, _, col = CAT[v["cat"]]
        rel = f'<span class="rel">{E(v["rel"])}</span>' if v.get("rel") else ""
        return (f'<div class="card"><div class="ch"><span class="no">{i}</span><span class="hl big" style="background:{col}">{E(v["word"])}</span>'
                f'<span class="pos">{name}</span>{rel}</div><div class="uz"><b>O‘zbekcha:</b> {E(v["uz"])}</div>'
                f'<div class="ex"><b>예문</b> {E(v["ex"])}</div></div>')

    cards = "".join(card(i + 1, v) for i, v in enumerate(d["vocab"]))
    qs = "".join(
        f'<div class="q"><div class="qt"><span class="qn">{k + 1}</span>{E(q["q"])}</div><ol class="opts">'
        + "".join(f'<li><span class="n">{NUM[j]}</span>{E(o)}</li>' for j, o in enumerate(q["opts"])) + "</ol></div>"
        for k, q in enumerate(d.get("questions", [])))
    ans = "".join(
        f'<div class="a"><div class="at">{k + 1}. 정답 {NUM[q["ans"] - 1]}</div><ul>'
        + "".join(f'<li class="{"ok" if j + 1 == q["ans"] else ""}"><span class="n">{NUM[j]}</span>{E(w)}</li>' for j, w in enumerate(q["why"])) + "</ul></div>"
        for k, q in enumerate(d.get("questions", [])))
    quiz = (f'<div class="quiz"><h2>TOPIK 문제로 확인하기<small>TOPIK uslubidagi savollar · javoblar oxirgi sahifada</small></h2>{qs}</div>' if qs else "")
    answers = (f'<div class="answers"><h2>정답과 풀이<small>Javoblar</small></h2>{ans}</div>' if ans else "")
    footer = f'{b["name"]} · {d["id"]} · {d["title"]}'
    contact = f'<div class="contact">{E(b["contact"])}</div>' if b.get("contact") else ""

    return f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>{E(d["title"])}</title>
<style>
@page {{ size: A4; margin: 15mm 16mm 17mm;
  @bottom-left {{ content: "{E(footer)}"; font: 7.5pt "Noto Sans CJK KR", sans-serif; color: #8a8fae; }}
  @bottom-right {{ content: counter(page) " / " counter(pages); font: 7.5pt "Noto Sans CJK KR", sans-serif; color: #8a8fae; }} }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; color: #1d1d33; font-family: "Noto Sans CJK KR", "Noto Sans KR", sans-serif; font-size: 10.5pt; }}
.wm {{ position: fixed; left: 50%; top: 50%; width: 118mm; transform: translate(-50%, -50%); opacity: {b["watermark_opacity"]}; z-index: -1; }}
.head {{ display:flex; justify-content:space-between; align-items:center; padding-bottom:3mm; border-bottom:2px solid {c["blue"]}; }}
.head img {{ height: 11mm; }}
.head span {{ font-size:9pt; color:{c["blue"]}; font-weight:700; letter-spacing:.3px }}
.badges {{ margin-top:4.5mm; display:flex; gap:2mm }}
.badge {{ font-size:8.5pt; font-weight:700; padding:1mm 3mm; border-radius:10mm; background:#eaf0fb; color:{c["blue"]} }}
.badge.red {{ background:{c["red"]}; color:#fff }}
h1 {{ font-family:"Noto Serif CJK KR", serif; font-size:20pt; margin:2.5mm 0 .5mm; font-weight:900; color:#14143a }}
.lead {{ color:#6b6f8c; font-size:9.5pt; margin-bottom:4mm }}
.legend {{ display:flex; flex-wrap:wrap; gap:2mm 5mm; padding:2.5mm 4mm; border:1px solid #e3e6f3; border-radius:2mm; font-size:9pt; margin-bottom:4mm; background:rgba(255,255,255,.7) }}
.lg {{ display:inline-flex; align-items:center; gap:1.5mm; font-weight:700 }}
.lg i {{ font-style:normal; color:#6b6f8c; font-weight:500 }}
.sw {{ width:4.5mm; height:3.2mm; border-radius:.8mm; display:inline-block }}
.passage p {{ font-family:"Noto Serif CJK KR", serif; font-size:11.4pt; line-height:1.85; margin:0 0 2.2mm; text-align:left; word-break:keep-all }}
.hl {{ padding:.4mm .9mm; border-radius:1mm; box-decoration-break:clone; -webkit-box-decoration-break:clone }}
h2 {{ font-size:13pt; font-weight:900; margin:0 0 1mm; color:{c["blue"]} }}
h2 small {{ font-size:9pt; color:#6b6f8c; font-weight:500; margin-left:2mm }}
.sub {{ color:#6b6f8c; font-size:9pt; margin-bottom:4mm }}
.vocab {{ page-break-before: always; }}
.grid {{ display:grid; grid-template-columns:1fr 1fr; gap:2.4mm; }}
.card {{ border:1px solid #dfe3f1; border-radius:2mm; padding:2.1mm 3mm; break-inside:avoid; background:rgba(255,255,255,.85) }}
.ch {{ display:flex; align-items:center; gap:2mm; margin-bottom:1.4mm; flex-wrap:wrap }}
.no {{ font-size:7.5pt; color:#9aa0bd; font-weight:700; width:4mm }}
.big {{ font-family:"Noto Serif CJK KR", serif; font-weight:700; font-size:11.5pt }}
.pos {{ font-size:7.5pt; color:#6b6f8c; border:1px solid #dfe3f1; border-radius:5mm; padding:.2mm 1.8mm }}
.rel {{ margin-left:auto; font-size:8.5pt; color:{c["blue"]}; font-weight:700 }}
.uz {{ font-family:"Noto Serif CJK KR", serif; font-size:9.6pt; margin:.6mm 0 }}
.uz b, .ex b {{ font-family:"Noto Sans CJK KR", sans-serif; font-size:8pt; color:#6b6f8c; font-weight:700; margin-right:1mm }}
.ex {{ font-family:"Noto Serif CJK KR", serif; font-size:9.6pt }}
.quiz {{ margin-top:3.5mm; padding-top:3mm; border-top:1px solid #e3e6f3 }}
.q {{ margin-bottom:3mm; break-inside:avoid }}
.qt {{ font-weight:700; font-size:10.5pt; margin-bottom:1mm; display:flex; gap:2mm; align-items:center }}
.qn {{ background:{c["blue"]}; color:#fff; border-radius:50%; width:6.5mm; height:6.5mm; display:inline-flex; align-items:center; justify-content:center; font-size:9.5pt; flex:none }}
.opts {{ list-style:none; padding:0 0 0 8.5mm; margin:0; font-family:"Noto Serif CJK KR", serif; font-size:10.4pt; line-height:1.65 }}
.n {{ margin-right:1.6mm }}
.answers {{ margin-top:5mm; border-top:2px dashed #cfd4ea; padding-top:4mm; break-inside:avoid }}
.a {{ margin-bottom:3.5mm; break-inside:avoid }}
.at {{ font-weight:900; color:{c["red"]}; margin-bottom:1mm }}
.a ul {{ list-style:none; margin:0; padding:0 0 0 2mm; font-size:9.8pt; line-height:1.75; color:#4a4e6a }}
.a li.ok {{ color:#1d1d33; font-weight:700 }}
.end {{ break-inside:avoid; margin-top:5mm; border:1.5px solid {c["blue"]}; border-radius:2.5mm; padding:4mm 5mm; display:flex; align-items:center; gap:5mm; background:#fff }}
.end img {{ height: 15mm; }}
.end .t {{ font-size:9.3pt; line-height:1.65; color:#33365a }}
.end .t b {{ color:{c["blue"]} }}
.contact {{ font-weight:700; color:{c["red"]} }}
</style></head><body>
<img class="wm" src="{img64('symbol.png')}">
<section>
  <div class="head"><img src="{img64('logo_horizontal.png')}"><span>O‘qish · {E(d["id"])}</span></div>
  <div class="badges"><span class="badge red">BEPUL</span><span class="badge">{E(d["level"])}</span><span class="badge">읽기 · O‘qish</span></div>
  <h1>{E(d["title"])}</h1>
  <div class="lead">색칠한 말 {len(d["vocab"])}개의 뜻과 예문은 2쪽에 있어요 · Rangli so‘zlarning ma’nosi va misollari — 2-sahifada</div>
  <div class="legend">{legend}</div>
  <div class="passage">{passage}</div>
  {quiz}
</section>
<section class="vocab">
  <h2>핵심 어휘 {len(d["vocab"])}<small>Asosiy so‘zlar</small></h2>
  <div class="sub">본문에 나온 순서 · 색 = 품사 · ≈ 비슷한 말 · ↔ 반대말</div>
  <div class="grid">{cards}</div>
  {answers}
  <div class="end"><img src="{img64('logo_vertical.png')}"><div class="t"><b>{E(b["name"])}</b> — {E(b["tagline"])}<br>{E(b["notice"])}{contact}</div></div>
</section>
</body></html>'''


def find_chrome():
    for n in ("google-chrome", "chromium", "chromium-browser", "chrome"):
        p = shutil.which(n)
        if p:
            return p
    return None


def to_pdf(html_path, pdf_path):
    chrome = find_chrome()
    if chrome:
        subprocess.run([chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--no-pdf-header-footer",
                        f"--print-to-pdf={pdf_path}", "file://" + os.path.abspath(html_path)],
                       check=True, capture_output=True, timeout=120)
        return
    # Chrome이 없으면 Playwright (npm i playwright && npx playwright install chromium)
    js = os.path.join(HERE, "pdf.js")
    subprocess.run(["node", js, os.path.abspath(html_path), os.path.abspath(pdf_path)], check=True, timeout=180)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    d = json.load(open(sys.argv[1], encoding="utf-8"))
    out = sys.argv[2] if len(sys.argv) > 2 else "."
    os.makedirs(out, exist_ok=True)
    check(d)
    stem = d.get("file") or f'StoryTOPIK_{d["id"].replace(" ", "")}_{d["title"].replace(" ", "_")}'
    h = os.path.join(out, stem + ".html")
    p = os.path.join(out, stem + ".pdf")
    open(h, "w", encoding="utf-8").write(build_html(d))
    to_pdf(h, p)
    print(p)


if __name__ == "__main__":
    main()
