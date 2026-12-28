# r2 퀴즈 (2026-12-28). 첫 보기가 정답 → build.py가 자리를 섞음.
# 아침: (급수, 유형, 지문, 문제, [(보기, 풀이)…], 짧은 해설, 열쇠=None)
def M(lv, typ, q, a, b, c, d, short): return (lv, typ, None, q, [(a,""),(b,""),(c,""),(d,"")], short, None)
P="( )에 알맞은 것을 고르십시오.\n"
MORNING=[
M("2급","문법",P+"아침을 ( ) 학교에 갔어요.","안 먹고","안 먹지만","안 먹으면","안 먹으러","-고 = va / …ib. 안 먹고 갔어요 = yemay ketdim."),
M("2급","어휘",P+"추우니까 코트를 ( ).","입으세요","신으세요","쓰세요","끼세요","Ust kiyim → 입다. Oyoq kiyim → 신다."),
M("3급","문법",P+"한국에 ( ) 지 일 년이 됐어요.","온","오는","올","오던","-(으)ㄴ 지 + vaqt = …ganimga … bo‘ldi."),
M("2급","어휘","‘가깝다’의 반대말은 무엇입니까?","멀다","좁다","낮다","짧다","가깝다 (yaqin) ↔ 멀다 (uzoq)."),
M("2급","문법",P+"시간이 있( ) 같이 영화 봐요.","으면","어서","지만","거나","-(으)면 = agar … bo‘lsa."),
M("3급","어휘",P+"은행에 가서 통장을 ( ).","만들었어요","지었어요","그렸어요","끓였어요","통장을 만들다 = hisob (daftarcha) ochmoq."),
M("2급","조사",P+"저는 매일 버스( ) 학교에 가요.","로","를","에","와","Transport + (으)로 = …da (bilan) borish."),
M("3급","문법",P+"숙제를 ( ) 나서 친구를 만났어요.","하고","해서","하면","하러","-고 나서 = …ib bo‘lgach."),
M("2급","어휘",P+"배가 ( ) 김밥을 먹었어요.","고파서","아파서","불러서","나와서","배가 고프다 = qorni och. 배가 부르다 = to‘q."),
M("3급","문법",P+"비가 올 것 ( ) 우산을 챙겼어요.","같아서","같지만","같으면","같거나","-(으)ㄹ 것 같다 = …ganga o‘xshaydi."),
M("2급","문법",P+"도서관에서는 큰 소리로 이야기하면 ( ).","안 돼요","안 해요","못 가요","안 와요","-(으)면 안 되다 = mumkin emas."),
M("3급","어휘",P+"내일 약속을 ( ) 다음 주에 만나요.","미루고","늘리고","비우고","버리고","약속을 미루다 = uchrashuvni keyinga surmoq."),
M("2급","어휘","‘덥다’의 반대말은 무엇입니까?","춥다","차다","시원하다","뜨겁다","Ob-havo: 덥다 ↔ 춥다. 뜨겁다 ↔ 차갑다 (narsa)."),
M("3급","문법",P+"한국 음식을 ( ) 본 적이 있어요?","먹어","먹고","먹으러","먹지","-아/어 본 적이 있다 = …ib ko‘rganmisiz."),
M("2급","조사",P+"이 선물은 친구( ) 받았어요.","한테서","에서","보다","처럼","…한테서 받다 = …dan olmoq."),
M("3급","어휘",P+"감기에 걸려서 병원에서 ( )을 받았어요.","처방전","영수증","신청서","초대장","처방전 = retsept."),
M("3급","문법",P+"음악을 ( ) 공부해요.","들으면서","듣게","들을까","듣던","-(으)면서 = bir vaqtda. 듣다 → 들으면서."),
M("2급","어휘",P+"길을 ( ) 경찰에게 물어봤어요.","몰라서","알아서","좁아서","넓어서","길을 모르다 = yo‘lni bilmaslik."),
M("3급","문법",P+"날씨가 점점 따뜻해( ) 있어요.","지고","져서","지면","질까","-아/어지고 있다 = …ib boryapti."),
M("3급","어휘",P+"아르바이트를 해서 생활비를 ( ).","벌어요","빌려요","갚아요","깎아요","돈을 벌다 = pul topmoq."),
M("3급","문법",P+"수업이 끝난 ( ) 질문해도 돼요.","후에","동안","전에","때문에","-(으)ㄴ 후에 = …gandan keyin."),
]
def E(typ, q, opts, short, key, lv="3급"): return (lv, typ, None, q, opts, short, key)
G="읽기 1–2번 유형 · 문법"; S="읽기 3–4번 유형 · 비슷한 의미"; I="읽기 21번 유형 · 관용 표현"
B="[ ] 부분과 의미가 가장 비슷한 것을 고르십시오.\n"
EVENING=[
E(G,P+"친구가 이사를 ( ) 해서 도와주러 갔다.",[("한다고","“ko‘chaman” degani uchun — boshqaning gapini yetkazish"),("하느라고","“ko‘chish bilan band bo‘lib” — gapiruvchining o‘z harakati"),("하더니","ko‘rgan narsadan keyingi o‘zgarish"),("할수록","“qancha …sa, shuncha” — mos emas")],"-ㄴ/는다고 해서 = …man degani uchun. Eshitgan gap sabab bo‘ladi.","Boshqaning gapi + 해서 → -다고 해서."),
E(S,B+"외국어는 [연습할수록] 실력이 는다.",[("연습하면 할수록","qancha mashq qilsangiz, shuncha — bir xil"),("연습하기는커녕","mashq qilish u yoqda tursin — teskari"),("연습한 채로","mashq qilgan holda — mos emas"),("연습하다가는","bunday qilaversangiz (yomon natija)")],"-(으)ㄹ수록 = -(으)면 -(으)ㄹ수록 = qancha …sa, shuncha.","수록 ko‘rsangiz, “shuncha” deb o‘qing."),
E(I,P+"그 가수의 노래를 듣고 ( ) 눈물이 났다.",[("가슴이 뭉클해서","ko‘ngli to‘lib ketib"),("발이 넓어서","tanishi ko‘p — mos emas"),("눈이 높아서","talabi baland — mos emas"),("손이 빨라서","ishi tez — mos emas")],"가슴이 뭉클하다 = ko‘ngli to‘lib, ta’sirlanib ketmoq.","눈물·감동 bo‘lsa 가슴 bilan keladigan iborani qidiring."),
E(G,P+"버스를 ( ) 지갑을 집에 두고 온 것이 생각났다.",[("타려다가","chiqmoqchi bo‘lib turganda"),("타느라고","chiqish bilan band bo‘lib — mos emas"),("타는 바람에","chiqib qolganim sababli — keyingi gapga mos emas"),("타도록","chiqadigan qilib — mos emas")],"-(으)려다가 = …moqchi bo‘lib turib (to‘xtab qoldim).","Niyat + boshqa narsa bo‘ldi → -(으)려다가."),
E(S,B+"이번 일은 [실패한 셈이다].",[("실패한 것이나 마찬가지이다","muvaffaqiyatsiz bo‘lgan hisob"),("실패할 리가 없다","bo‘lishi mumkin emas — teskari"),("실패할 뻔했다","sal qoldi — bo‘lmagan"),("실패한 척했다","o‘zini shunday ko‘rsatdi")],"-(으)ㄴ 셈이다 ≈ -(으)ㄴ 것이나 마찬가지이다 = …gan hisob.","뻔했다 — bo‘lmagan. 셈이다 — amalda bo‘lgan."),
E(G,P+"아무리 ( ) 그 문제는 혼자 풀기 어렵다.",[("똑똑해도","qanchalik aqlli bo‘lsa ham"),("똑똑해서","aqlli bo‘lgani uchun"),("똑똑하려면","aqlli bo‘lish uchun"),("똑똑하더니","aqlli edi, keyin…")],"아무리 -아/어도 = qanchalik … bo‘lsa ham.","아무리 → doim -아/어도 bilan juft."),
E(I,P+"시험이 코앞이라 ( ) 공부하고 있다.",[("밤을 새워 가며","tunni tongga ulab"),("손을 떼고","ishni tashlab — teskari"),("한눈을 팔며","chalg‘ib — teskari"),("바람을 맞으며","aldanib qolib (kelmadi) — mos emas")],"밤을 새우다 = uxlamay tong ottirmoq.","코앞 = juda yaqin → kuchli harakat iborasi kerak."),
E(G,P+"날씨가 좋( ) 주말에 등산을 갑시다.",[("으면","agar yaxshi bo‘lsa — taklif bilan mos"),("아서","sabab -아서 taklif (-ㅂ시다) bilan ishlatilmaydi"),("더니","o‘tgan kuzatuv — mos emas"),("느라고","“band bo‘lib” — sifatga qo‘shilmaydi")],"Taklif (-ㅂ시다) bilan: shart -(으)면 yoki sabab -(으)니까.","-아서 + -ㅂ시다 ❌."),
E(S,B+"그 사람은 [가수일 뿐만 아니라] 배우이기도 하다.",[("가수인 데다가","qo‘shiqchi ekani ustiga"),("가수인 반면에","qo‘shiqchi, ammo — qarama-qarshi"),("가수 대신에","qo‘shiqchi o‘rniga"),("가수인 척하고","o‘zini qo‘shiqchi qilib")],"-(으)ㄹ 뿐만 아니라 ≈ -(으)ㄴ 데다가 = nafaqat … balki.","이기도 하다 — qo‘shimcha ma’no belgisi."),
E(G,P+"동생이 밥을 다 ( ) 화를 냈다.",[("먹어 버려서","yeb qo‘ygani uchun (afsus)"),("먹어 보고","tatib ko‘rib"),("먹어야","yesagina — ma’nosiz"),("먹을 테니까","yeyishi uchun — kelasi zamon")],"-아/어 버리다 = …ib qo‘ymoq (afsus yoki yengillik).","화를 냈다 bor → afsus ma’nosi → 버리다."),
E("읽기 25–27번 유형 · 신문 제목","신문 기사의 제목을 가장 잘 설명한 것을 고르십시오.\n“독감 환자 급증, 병원마다 긴 줄”",[("독감에 걸린 사람이 갑자기 늘어서 병원이 붐빈다.","급증 = keskin ko‘payish, 긴 줄 = uzun navbat"),("독감 환자가 줄어서 병원이 한가하다.","급증 — ko‘payish"),("병원이 줄어서 독감 환자가 늘었다.","sarlavhada yo‘q"),("독감 주사를 맞으려고 학교에 줄을 섰다.","주사·학교 haqida gap yo‘q")],"급증 (急增) = keskin ko‘payish. 마다 = har bir.","급증 ↔ 급감. Sarlavhada juda ko‘p uchraydi.","4급 도전"),
E(G,P+"한국어를 잘하( ) 매일 연습해야 한다.",[("려면","gapirish uchun — keyin …해야 한다"),("더니","kuzatuv — mos emas"),("다가","o‘rtada uzilish"),("자마자","bilanoq — mos emas")],"-(으)려면 = …ish uchun (shart). Keyin odatda -아/어야 한다.","해야 한다 ko‘rsangiz, -(으)려면 ni tekshiring."),
E(S,B+"피곤해서 [눕자마자] 잠이 들었다.",[("눕기가 무섭게","yotishi bilanoq"),("눕다 보면","yotib yursang — odat"),("누운 김에","yotgan ekanman deb"),("누워 봤자","yotsa ham foydasiz")],"-자마자 ≈ -기가 무섭게 = …ishi bilanoq.","-기가 무섭게 og‘zaki nutqda ko‘p uchraydi."),
E(I,P+"두 사람은 ( ) 말하지 않아도 서로의 마음을 안다.",[("눈빛만 봐도","ko‘z qarashidanoq"),("귀가 얇아서","gapga ishonuvchan"),("콧대가 높아서","kekkaygan"),("입이 짧아서","ovqat tanlaydigan")],"눈빛만 봐도 알다 = bir qarashdan tushunmoq.","말하지 않아도 → 눈 bilan bog‘liq ibora."),
E(G,P+"그 영화는 여러 번 ( ) 만큼 재미있다.",[("볼","ko‘rsa arziydigan darajada"),("보거나","yoki — mos emas"),("보던","ko‘rib yurgan"),("보느라","band bo‘lib")],"-(으)ㄹ 만큼 = …darajada.","만큼 oldida: kelasi shakl -(으)ㄹ = daraja."),
E(S,B+"아무도 [모를 리가 없다].",[("알 것이 틀림없다","albatta biladi"),("모를 수도 있다","bilmasligi mumkin — kuchsiz"),("알 턱이 없다","bilishi mumkin emas — teskari"),("모르는 척한다","bilmaganga oladi")],"-(으)ㄹ 리가 없다 = …bo‘lishi mumkin emas. 모를 리 없다 = albatta biladi.","Ikki inkor = kuchli tasdiq."),
E(G,P+"요즘은 바빠서 친구를 만나기( ) 전화도 못 한다.",[("는커녕","uchrashish u yoqda tursin"),("만큼","darajada"),("부터","dan boshlab"),("조차","hatto — bu o‘rinda 만나기 bilan mos emas")],"-기는커녕 = …ish u yoqda tursin, hatto … ham yo‘q.","Keyin 도 못 kelsa → 는커녕."),
E("읽기 19–20번 유형 · 접속 표현",P+"한국 생활은 처음에는 힘들 수 있다. ( ) 시간이 지나면 대부분 익숙해진다.",[("그러나","ammo — qarama-qarshi fikr"),("그래서","shuning uchun — mos emas"),("게다가","ustiga-ustak — bir xil yo‘nalish"),("예를 들면","masalan")],"Oldin qiyin, keyin yaxshi → 그러나 (ammo).","Ikki gapning yo‘nalishi teskari bo‘lsa — 그러나."),
]
R="글의 내용과 같은 것을 고르십시오."; C="글의 중심 생각으로 알맞은 것을 고르십시오."; F="( )에 들어갈 말로 가장 알맞은 것을 고르십시오."
def RD(typ, passage, q, opts, short, key): return ("3급", typ, passage, q, opts, short, key)
def o(a,aw,b,bw,c,cw,d,dw): return [(a,aw),(b,bw),(c,cw),(d,dw)]
READING=[
RD("읽기 · 안내문","[도서관 겨울 방학 안내]\n기간: 1월 4일 ~ 2월 26일\n시간: 평일 09:00 ~ 18:00 (토·일 휴관)\n책은 한 사람이 10권까지, 3주 동안 빌릴 수 있습니다.",R,o("방학에는 주말에 도서관을 이용할 수 없다.","토·일 휴관","방학에는 밤 9시까지 연다.","18:00까지","책은 3권까지 빌릴 수 있다.","10권, 기간이 3주","빌린 책은 10일 안에 돌려줘야 한다.","3주"),"휴관 = yopiq. 10권 — soni, 3주 — muddati.","Raqamlarni almashtirib tuzoq qo‘yiladi."),
RD("읽기 · 내용 일치","나는 요즘 아침마다 학교까지 걸어간다. 처음에는 30분이나 걸려서 힘들었다. 하지만 걷기 시작한 후로 잠도 잘 자고 수업 시간에 덜 졸게 되었다.",R,o("걷기 시작한 뒤에 잠을 잘 자게 되었다.","글과 같음","나는 처음부터 걷는 것이 쉬웠다.","처음에는 힘들었다","학교까지 걸어서 10분이 걸린다.","30분","요즘 수업 시간에 더 많이 존다.","덜 존다"),"덜 = kamroq. 덜 졸다 = kamroq mudramoq.","덜 ↔ 더 ni diqqat bilan o‘qing."),
RD("읽기 · 중심 생각","시험 전날 밤을 새워 공부하는 학생이 많다. 그런데 잠을 못 자면 외운 것도 잘 생각나지 않는다. 시험 전날에는 새로운 것을 공부하기보다 푹 자는 것이 낫다.",C,o("시험 전날에는 잘 자는 것이 중요하다.","마지막 문장","시험 전날에는 밤을 새워야 한다.","반대","시험 전에는 새 책을 사야 한다.","없는 내용","잠을 자면 외운 것을 잊어버린다.","반대"),"-기보다 …는 것이 낫다 = …gandan ko‘ra … yaxshi.","Asosiy fikr odatda oxirgi gapda."),
RD("읽기 · 빈칸","한국의 식당에서는 물과 반찬을 무료로 주는 곳이 많다. 그래서 외국인들은 반찬을 더 달라고 하면 돈을 내야 하는지 걱정한다. 하지만 대부분의 식당에서는 ( ).",F,o("더 달라고 해도 돈을 받지 않는다","걱정할 필요 없다는 흐름","반찬을 한 번만 준다","흐름에 반대","물을 따로 사야 한다","첫 문장과 반대","외국인은 들어갈 수 없다","관계 없음"),"하지만 = lekin → xavotir bekor degan fikr keladi.","Bo‘sh joydan oldingi bog‘lovchiga qarang."),
RD("읽기 · 안내문","[외국인 유학생 한국어 말하기 대회]\n대상: 한국에서 공부하는 외국인 학생\n주제: 나의 한국 생활\n신청: 4월 10일까지 이메일로\n※ 말하기 시간은 3분, 원고를 보고 읽을 수 없습니다.",R,o("발표할 때 원고를 보면 안 된다.","※ 줄","신청은 직접 방문해서 해야 한다.","이메일","한국 학생도 참가할 수 있다.","외국인만","한 사람이 10분 동안 말한다.","3분"),"원고를 보고 읽을 수 없다 = matnga qarab o‘qib bo‘lmaydi.","※ belgisidagi qator ko‘p so‘raladi."),
RD("읽기 · 내용 일치","민지 씨는 작년에 꽃집을 열었다. 처음에는 손님이 거의 없었다. 그래서 꽃 키우는 방법을 짧은 영상으로 만들어 올렸는데, 영상을 본 사람들이 가게에 찾아오기 시작했다.",R,o("영상을 올린 뒤에 손님이 늘기 시작했다.","글과 같음","민지 씨는 가게를 연 지 십 년이 되었다.","작년","처음부터 손님이 많았다.","거의 없었다","민지 씨는 영상을 만드는 회사에 다닌다.","꽃집"),"-기 시작하다 = …a boshlamoq.","Oldin → keyin o‘zgarishni toping."),
RD("읽기 · 중심 생각","모르는 단어가 나올 때마다 바로 사전을 찾는 사람이 있다. 그러면 읽는 흐름이 끊겨서 글 전체를 이해하기 어렵다. 먼저 끝까지 읽고 중요한 단어만 나중에 찾는 것이 좋다.",C,o("먼저 전체를 읽고 단어는 나중에 찾는 것이 좋다.","마지막 문장","모르는 단어는 바로 찾아야 한다.","반대","사전은 사용하지 않는 것이 좋다.","중요한 단어는 찾음","글은 짧게 써야 한다.","관계 없음"),"흐름이 끊기다 = o‘qish ohangi uzilmoq.","Bu usul TOPIK읽기da ham asqotadi."),
RD("읽기 · 빈칸","겨울에는 해가 짧아서 햇빛을 보는 시간이 줄어든다. 햇빛을 적게 보면 기분이 쉽게 가라앉을 수 있다. 그러므로 겨울에도 낮에 잠깐이라도 ( ).",F,o("밖에 나가 걷는 것이 좋다","햇빛을 보라는 결론","집에서 커튼을 닫는 것이 좋다","반대","밤에 운동을 하는 것이 좋다","낮·햇빛과 무관","잠을 적게 자야 한다","관계 없음"),"그러므로 = shuning uchun → xulosa.","그러므로 keyin oldingi sababga mos maslahat keladi."),
RD("읽기 · 심정","면접 결과를 기다리는 일주일 동안 아무것도 손에 잡히지 않았다. 드디어 문자가 왔다. ‘합격’이라는 두 글자를 보는 순간 [나도 모르게 자리에서 벌떡 일어났다].","[ ] 부분에 나타난 ‘나’의 심정으로 알맞은 것을 고르십시오.",o("기쁘다","합격 소식","지루하다","맞지 않음","억울하다","맞지 않음","부끄럽다","맞지 않음"),"벌떡 일어나다 = sakrab turmoq. 손에 잡히지 않다 = qo‘l ishga bormaslik.","Voqea (합격) hisni ko‘rsatadi."),
]
