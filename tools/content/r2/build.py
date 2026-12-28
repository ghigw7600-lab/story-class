# python tools/content/r2/build.py → content/r2.json (검사 포함)
import json, random, sys
from pathlib import Path
from collections import Counter
from quiz import *
from cards import *
err=[]
def check(c,m):
    if not c: err.append(m)
def mk(sort,lv,typ,passage,q,opts,short,key,rnd,morning):
    correct=opts[0][0]; o=opts[:]; rnd.shuffle(o); names=[x[0] for x in o]; full=None
    if key: full="\n\n".join([f"✅ {correct}\n{opts[0][1]}"]+[f"❌ {n}\n{w}" for n,w in opts[1:]])+f"\n\n🔑 {key}"
    head=f"{'☀️' if morning else '🎯'} {lv} · {typ}\n"
    check(len(head+q)<=300,f"문제 길이 {q[:40]}"); check(len(set(names))==4,f"보기 중복 {q[:30]}")
    check(all(len(n)<=100 for n in names),f"보기 길이 {q[:30]}"); check(len(short)<=200,f"짧은 해설 {short[:40]}")
    return dict(sort=sort,source=f"STORY 연습문제 · {typ}",level=lv,passage=passage,question=q,options=names,correct=names.index(correct),explain_short=short,explain_full=full)
def group(lst,base,morning=False):
    for seed in range(20000):
        r=random.Random(seed); out=[mk(base+i,*t,r,morning) for i,t in enumerate(lst)]
        c=[sum(x["correct"]==i for x in out) for i in range(4)]
        if max(c)-min(c)<=1 and not any(out[i]["correct"]==out[i+1]["correct"]==out[i+2]["correct"] for i in range(len(out)-2)): return out
    raise SystemExit("balance")
mo=group(MORNING,1100,True); ev=group(EVENING,2100); rd=group(READING,3100)
cards=[]
KEYS=["kind","tag","body_ko","body_uz","question","options","answer","note_uz","expr_ko","meaning_uz","meaning_ko","level","examples","asset_key","sort","status"]
def add(kind,tag,key,i,**d):
    c={k:None for k in KEYS}; c.update(kind=kind,tag=tag,asset_key=f"r2-{key}-{i+1:02}",sort=2000+i,status="draft",examples=[]); c.update(d); cards.append(c)
for i,(t,b) in enumerate(MISTAKE): add("tip","mistake","mistake",i,body_ko=t,body_uz=b)
for i,d in enumerate(EXPR): add("expression",None,"expr",i,**d)
for i,(tag,t,b) in enumerate(STUDY): add("tip",tag,"study",i,body_ko=t,body_uz=b)
for i,(tag,d) in enumerate(FUN+FUN_TXT+JOIN):
    d=dict(d)
    if tag in ("emoji","culture"):
        d["options"]=d["options"][:]; random.Random(i*7+3).shuffle(d["options"]); check(d["answer"] in d["options"],"fun 정답")
    add("fun",tag,"fun",i,**d)
W=[x for pair in zip(W51,W52) for x in pair]
for i,(q,a) in enumerate(W): add("writing","51" if i%2==0 else "52","writing",i,body_ko=q,answer=a)
for c in cards:
    check(len(c["body_uz"] or "")<=900,"본문 길이 "+c["asset_key"])
    check(len(c["note_uz"] or "")<=200,"해설 길이 "+c["asset_key"])
    check("'" not in json.dumps([c["body_uz"],c["note_uz"],c["question"],c["meaning_uz"],c["examples"]],ensure_ascii=False).replace("['","").replace("']",""),"곧은 따옴표 "+c["asset_key"])
root=Path(__file__).resolve().parents[3]
# r1·지난 창고와 겹치는지
old=json.load(open(root/"content/r1.json",encoding="utf-8"))
sql="".join(open(root/f"supabase/seed/{f}_content.sql",encoding="utf-8").read() for f in ["starter","autopilot","fun"])
oq={q["question"] for q in old["quizzes"]}
for q in mo+ev+rd: check(q["passage"] is not None or (q["question"] not in oq and f"'{q['question']}'" not in sql),"문제 겹침 "+q["question"])
for d in EXPR: check(f"'{d['expr_ko']}'" not in sql,"표현 겹침 "+d["expr_ko"])
for c in cards:
    if c["tag"] in ("grammar","word","tip","mistake"): check(f"'{c['body_ko']}'" not in sql and c["body_ko"] not in {x["body_ko"] for x in old["cards"]},"팁 겹침 "+c["body_ko"])
    if c["kind"]=="fun" and c["expr_ko"]: check(f"'{c['expr_ko']}'" not in sql,"재미 겹침 "+c["expr_ko"])
if err: print("오류:",*err,sep="\n "); sys.exit(1)
json.dump(dict(id="r2",quizzes=mo+ev+rd,listening=[],cards=cards,news=[]),open(root/"content/r2.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
print("OK 아침",len(mo),"저녁",len(ev),"읽기",len(rd),Counter((c["kind"],c["tag"]) for c in cards))
