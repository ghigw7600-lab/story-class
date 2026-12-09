# python tools/content/r1/build.py → content/r1.json (글자 수·정답 자리·보기 중복 검사 포함)
import json, random, sys
from quiz import *
from cards import *
err=[]
def check(c, m): 
    if not c: err.append(m)
def mk(sort, lv, typ, passage, q, opts, short, key, rnd, slot):
    correct=opts[0][0]; o=opts[:]; rnd.shuffle(o)
    names=[x[0] for x in o]
    full=None
    if key:
        lines=[f"✅ {correct}\n{opts[0][1]}"]+[f"❌ {n}\n{w}" for n,w in opts[1:]]
        full="\n\n".join(x[:2]+x[2:] for x in lines)+f"\n\n🔑 {key}"
    head=f"🎯 {lv} · {typ}\n" if slot!="morning" else f"☀️ {lv} · {typ}\n"
    check(len(head+q)<=300, f"문제 길이 {len(head+q)}: {q[:40]}")
    check(all(len(n)<=100 for n in names), f"보기 길이: {q[:30]}")
    check(len(set(names))==4, f"보기 중복: {q[:30]}")
    check(len(short)<=200, f"짧은 해설 {len(short)}: {short[:40]}")
    return dict(sort=sort, source=f"STORY 연습문제 · {typ}", level=lv, passage=passage, question=q, options=names, correct=names.index(correct), explain_short=short, explain_full=full)
def balance(items):  # 정답 위치가 고르게 나올 때까지
    for seed in range(5000):
        r=random.Random(seed); out=[f(r) for f in items]
        c=[sum(x["correct"]==i for x in out) for i in range(4)]
        runs=all(not(out[i]["correct"]==out[i+1]["correct"]==out[i+2]["correct"]) for i in range(len(out)-2))
        if max(c)-min(c)<=1 and runs: return out
    raise SystemExit("balance")
def group(lst, base, slot): 
    return balance([ (lambda r,i=i,t=t: mk(base+i,*t,r,slot)) for i,t in enumerate(lst)])
ev=group(EVENING,2000,"evening"); rd=group(READING,3000,"reading"); mo=group(MORNING,1000,"morning")
li=[]
ls=balance([ (lambda r,i=i,t=t: mk(4000+i,t[1],t[2],None,t[4],t[5],t[6],t[7],r,"listening")) for i,t in enumerate(LISTENING)])
for t,x in zip(LISTENING,ls): x["key"]=t[0]; x["script"]=t[3]; li.append(x)
cards=[]
E=dict(examples=[],status="draft")
for i,(t,b) in enumerate(MISTAKE): cards.append(dict(E,kind="tip",tag="mistake",body_ko=t,body_uz=b,asset_key=f"r1-mistake-{i+1:02}",sort=1000+i))
for i,(tag,t,b) in enumerate(INFO): cards.append(dict(E,kind="tip",tag=tag,body_ko=t,body_uz=b,asset_key=f"r1-info-{i+1:02}",sort=1000+i))
for i,(tag,d) in enumerate(FUN):
    cards.append(dict(E,kind="fun",tag=tag,asset_key=f"r1-fun-{i+1:02}",sort=1000+i,**d))
    if tag in("emoji","culture"):
        check(d["answer"] in d["options"], "fun 정답 없음 "+d["question"]); check(len(d["note_uz"])<=200, f"fun 해설 {len(d['note_uz'])} {d['question']}")
        r=random.Random(i*7+3); r.shuffle(d["options"])
keys=["kind","tag","body_ko","body_uz","question","options","answer","note_uz","expr_ko","meaning_uz","examples","asset_key","sort","status"]
cards=[{k:c.get(k) for k in keys} for c in cards]
for c in cards:
    if c["body_uz"]: check(len(c["body_uz"])<=900, f"본문 길이 {len(c['body_uz'])} {c['asset_key']}")
    for k in ("body_uz","note_uz","question"):
        if c[k] and ("'" in c[k]): err.append(f"곧은 따옴표 {c['asset_key']}")
for n in NEWS: check(len(n["title_uz"])<=120 and len(n["body_uz"])<=700, "news "+n["title_uz"])
out=dict(id="r1", quizzes=mo+ev+rd, listening=li, cards=cards, news=NEWS,
  old=dict(skip=sorted(SKIP), fix={str(k):v for k,v in FIX.items()}, level=LEVEL))
print("오류:",*err,sep="\n ") if err else print("OK")
for n,l in (("아침",mo),("저녁",ev),("읽기",rd),("듣기",li)): print(n,len(l),[sum(x["correct"]==i for x in l) for i in range(4)])
from collections import Counter
print(Counter((c["kind"],c["tag"]) for c in cards), "news",len(NEWS))
if err: sys.exit(1)
from pathlib import Path
dst=Path(__file__).resolve().parents[3]/"content"; dst.mkdir(exist_ok=True)
json.dump(out,open(dst/"r1.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
