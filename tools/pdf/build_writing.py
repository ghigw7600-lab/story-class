import json,html
items=json.load(open('items.json'))
i51=[i for i in items if i['tag']=='51']; i52=[i for i in items if i['tag']=='52']
E=html.escape
def qhtml(q):
    t=E(q).replace('( ㉠ )','<span class="blank">( ㉠ )</span>').replace('( ㉡ )','<span class="blank">( ㉡ )</span>')
    return t.replace('\n','<br>')
def prob(n,i):
    return f'''<div class="prob"><div class="ph"><span class="num">{n}</span><span class="tag">{i['tag']}-savol</span></div>
<div class="box">{qhtml(i['q'])}</div>
<div class="lines"><div>㉠</div><div>㉡</div></div></div>'''
def ans(n,i):
    a=E(i['a']).replace('\n','<br>')
    return f'<div class="ans"><span class="num s">{n}</span><div>{a}</div></div>'
allq=[(n+1,i) for n,i in enumerate(i51+i52)]
probs=''.join(prob(n,i) for n,i in allq)
answers=''.join(ans(n,i) for n,i in allq)
doc=f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap" rel="stylesheet">
<style>
@page {{ size: A4; margin: 16mm 15mm 18mm; }}
* {{ box-sizing: border-box; }}
body {{ font-family: 'Noto Sans KR', sans-serif; color: #1c1c3a; font-size: 11pt; line-height: 1.6; margin: 0; }}
.cover {{ height: 255mm; display: flex; flex-direction: column; justify-content: space-between; background: linear-gradient(150deg,#2c2c7c,#222260 55%,#121238); color: #fff; padding: 22mm 18mm; border-radius: 6mm; page-break-after: always; }}
.brand {{ font-weight: 900; font-size: 15pt; display:flex; align-items:center; gap:8px }}
.dot {{ width:11px;height:11px;border-radius:50%;display:inline-block }}
.cover h1 {{ font-size: 40pt; line-height: 1.12; margin: 0; font-weight: 900; }}
.cover .badge {{ display:inline-block; background:#e0313f; padding:5px 16px; border-radius:30px; font-weight:900; letter-spacing:2px; font-size:13pt; margin-bottom:18px }}
.cover .sub {{ color:#8fb4ff; font-size:15pt; font-weight:700; margin-top:16px }}
.cover .foot {{ display:flex; justify-content:space-between; font-weight:700; color:#c3ccf5 }}
h2 {{ font-size: 18pt; font-weight: 900; margin: 0 0 4mm; color:#222260; border-bottom: 3px solid #e0313f; padding-bottom: 2mm; }}
h3 {{ font-size: 13pt; margin: 6mm 0 2mm; color:#2f6fe0 }}
.tip {{ background:#f2f5ff; border-radius:3mm; padding:4mm 5mm; margin:2mm 0 }}
.tip li {{ margin: 1.2mm 0 }}
.ko {{ color:#555; font-size:10pt }}
.guide {{ page-break-after: always; }}
.prob {{ break-inside: avoid; margin-bottom: 7mm; }}
.ph {{ display:flex; align-items:center; gap:8px; margin-bottom:2mm }}
.num {{ background:#222260; color:#fff; font-weight:900; border-radius:50%; width:8mm; height:8mm; display:inline-flex; align-items:center; justify-content:center; font-size:11pt }}
.num.s {{ width:7mm; height:7mm; font-size:10pt; flex:none }}
.tag {{ font-weight:700; color:#e0313f }}
.box {{ border:1.5px solid #c9d2f0; border-radius:3mm; padding:4mm 5mm; font-size:12pt; line-height:1.9 }}
.blank {{ font-weight:900; color:#2f6fe0 }}
.lines div {{ border-bottom:1px solid #b9bfd6; height:10mm; padding-top:3mm; color:#999; font-weight:700 }}
.answers {{ page-break-before: always; }}
.ans {{ display:flex; gap:4mm; padding:2.5mm 0; border-bottom:1px dashed #d5d9ea; break-inside: avoid; }}
.end {{ margin-top:8mm; background:#222260; color:#fff; border-radius:3mm; padding:5mm 6mm; }}
.end b {{ color:#8fb4ff }}
</style></head><body>
<div class="cover">
 <div class="brand"><span class="dot" style="background:#e0313f"></span><span class="dot" style="background:#2f6fe0;margin-left:-6px"></span>STORY Korean</div>
 <div>
  <div class="badge">BEPUL</div>
  <h1>TOPIK II<br>51–52 yozish<br>mashqlari</h1>
  <div class="sub">26 ta mashq + javoblar · yechish usuli</div>
 </div>
 <div class="foot"><span>@storytopik</span><span>by STORY CONSULTING</span></div>
</div>

<div class="guide">
<h2>51–52 qanday yechiladi?</h2>
<p>51 va 52-savollarda matndagi ikkita bo‘sh joyga ( ㉠, ㉡ ) mos gap yozasiz. Har bir savol — <b>10 ball</b>. Ko‘p o‘quvchi bu yerda oson ballni yo‘qotadi, aslida qoidasi oddiy 👇</p>

<h3>✉️ 51-savol — amaliy matn (xat, e’lon, xabar)</h3>
<div class="tip"><ul>
<li><b>Matnning uslubiga qarang.</b> Matn «-습니다» bilan bo‘lsa, siz ham «-습니다», «-아요/어요» bilan bo‘lsa — «-아요/어요». <span class="ko">(문체 맞추기)</span></li>
<li><b>Bo‘sh joydan keyingi gapni o‘qing.</b> Javob ko‘pincha o‘sha yerda yashiringan bo‘ladi.</li>
<li>Savol belgisi «?» bo‘lsa — so‘roq gap yozing: <b>-(으)ㄹ까요? / -아도 될까요?</b></li>
<li>Juda uzun yozmang — bitta aniq gap yetarli.</li>
</ul></div>

<h3>📄 52-savol — tushuntirish matni</h3>
<div class="tip"><ul>
<li><b>Faqat yozma uslub: «-다».</b> «-아요/어요» yozsangiz ball tushadi. <span class="ko">(-ㄴ다/는다, -는 것이다)</span></li>
<li><b>Bog‘lovchilarga qarang:</b> 그러나 / 하지만 → oldingi gapga qarama-qarshi, 따라서 / 그러므로 → xulosa, 왜냐하면 → sabab.</li>
<li>Xulosa gapida ko‘p ishlatiladi: <b>-는 것이 좋다, -아야 한다, -(으)ㄹ 필요가 있다</b>.</li>
<li>Matndagi so‘zlarni qayta ishlating — bu xato qilish ehtimolini kamaytiradi.</li>
</ul></div>

<h3>📝 Bu daftardan qanday foydalanish kerak?</h3>
<div class="tip"><ul>
<li>Avval o‘zingiz yozing (har biriga 3–4 daqiqa), keyin oxiridagi javoblar bilan solishtiring.</li>
<li>Javoblarda bir nechta to‘g‘ri variant bor ( / bilan ajratilgan). Ma’nosi va uslubi to‘g‘ri bo‘lsa — sizning javobingiz ham to‘g‘ri.</li>
<li>Har kuni kanalda yangi yozish mashqi chiqadi — javobingizni izohlarda yozing, biz ko‘rib chiqamiz.</li>
</ul></div>
<p class="ko" style="margin-top:6mm">※ Bu mashqlar STORY Korean jamoasi tomonidan tuzilgan (rasmiy TOPIK savollari emas). Rasmiy oldingi testlar: topik.go.kr</p>
</div>

<h2>Mashqlar · 연습 문제</h2>
<p class="ko">1–13: 51-savol (amaliy matn) · 14–26: 52-savol (tushuntirish matni)</p>
{probs}

<div class="answers">
<h2>Javoblar · 모범 답안</h2>
{answers}
<div class="end">Har kuni yangi mashqlar va TOPIK maslahatlari — <b>@storytopik</b><br>Bepul materiallar botimizda: 📚 Materiallar</div>
</div>
</body></html>'''
open('writing51-52.html','w').write(doc)
