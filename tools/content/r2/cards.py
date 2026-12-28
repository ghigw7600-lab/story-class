# r2 카드 (2026-12-28). 우즈벡어 새 문장 — 현지인 확인 필요.
MISTAKE=[
("-고 싶다 vs -고 싶어 하다","“Do‘stim Koreyaga bormoqchi” deganda ko‘p adashamiz.\n\n❌ 친구는 한국에 가고 싶어요.\n✅ 친구는 한국에 가고 싶어 해요.\n\n🔑 Men/sen → -고 싶다\n🔑 U (boshqa odam) → -고 싶어 하다\n\n✍️ O‘zingiz sinang: 동생은 핸드폰을 ( 사다 ) → izohga yozing 👇"),
("때 vs 동안","O‘zbekchada ikkalasi ham “…da” bo‘lib ketadi.\n\n❌ 방학 때 동안 일했어요.\n✅ 방학 동안 일했어요. (butun muddat)\n✅ 방학 때 고향에 갔어요. (shu paytda bir marta)\n\n🔑 동안 = davomida · 때 = paytida"),
("모르다 → 몰라요","❌ 저는 모라요. / 모르아요.\n✅ 저는 몰라요.\n\n🔑 르 bilan tugagan fe’llar: ㄹ qo‘shiladi.\n모르다 → 몰라요\n부르다 → 불러요\n빠르다 → 빨라요\n고르다 → 골라요"),
("-지만 vs -는데","“Lekin” deganda har doim -지만 emas.\n\n✅ 비싸지만 샀어요. (aniq qarama-qarshi)\n✅ 지금 가는데, 뭐 사 갈까요? (vaziyatni aytib, keyin savol)\n\n❌ 지금 가지만, 뭐 사 갈까요?\n\n🔑 Keyin savol yoki iltimos kelsa → -(으)ㄴ/는데"),
("결혼하다 · 만나다 + 와/과","“U bilan uchrashdim” — qaysi qo‘shimcha?\n\n✅ 친구를 만났어요.\n✅ 친구하고 만났어요.\n❌ 친구에게 만났어요.\n\n✅ 그 사람과 결혼했어요.\n❌ 그 사람에게 결혼했어요.\n\n🔑 만나다 → 을/를 yoki 와/과 · 결혼하다 → 와/과"),
("덥다 · 더워요","❌ 날씨가 덥어요.\n✅ 날씨가 더워요.\n\n🔑 ㅂ fe’l/sifat: ㅂ → 우\n덥다 → 더워요\n춥다 → 추워요\n어렵다 → 어려워요\n\n❗ 입다 → 입어요 (o‘zgarmaydi)"),
("여러 vs 여러 가지","❌ 저는 여러를 좋아해요.\n✅ 저는 여러 가지를 좋아해요.\n✅ 여러 나라에 가 봤어요.\n\n🔑 여러 + ot (나라, 번, 명)\n🔑 Ot bo‘lmasa → 여러 가지"),
("쓰기 — ‘너무’ va ‘진짜’","TOPIK 쓰기da og‘zaki so‘zlar ball tushiradi.\n\n❌ 환경 문제는 진짜 심각하다.\n✅ 환경 문제는 매우 심각하다.\n\n진짜 → 정말로 / 실제로\n너무 → 매우 / 지나치게\n근데 → 그런데\n한테 → 에게"),
("몇 살 vs 연세","Kattalarga yosh so‘rash:\n\n❌ 할아버지, 몇 살이에요?\n✅ 할아버지, 연세가 어떻게 되세요?\n\n이름 → 성함\n나이 → 연세\n집 → 댁\n밥 → 진지\n\n🔑 Hurmat so‘zi alohida yodlanadi."),
]
def X(e,uz,ko,note,a,au,b,bu,lv="TOPIK II"): return dict(expr_ko=e,meaning_uz=uz,meaning_ko=ko,note_uz=note,examples=[{"ko":a,"uz":au},{"ko":b,"uz":bu}],level=lv)
EXPR=[
X("마음에 들다","Yoqib qolmoq","좋게 느껴지다","Narsa, joy yoki odam yoqqanda aytiladi.","이 옷이 마음에 들어요.","Bu kiyim menga yoqdi.","방이 마음에 안 들어요.","Xona menga yoqmadi.","TOPIK I"),
X("신경 쓰다","E’tibor bermoq","관심을 두고 걱정하다","Biror narsani o‘ylab, ahamiyat berganda.","건강에 신경 써야 해요.","Sog‘liqqa e’tibor berish kerak.","너무 신경 쓰지 마세요.","Ko‘p o‘ylamang."),
X("정신이 없다","Boshi qotib yurmoq","바빠서 여유가 없다","Juda band yoki shoshgan paytda.","이사 때문에 정신이 없어요.","Ko‘chish bilan boshim qotgan.","아침에는 정신이 없어요.","Ertalab hammasi shoshilinch."),
X("이거 뭐예요?","Bu nima?","물건을 물어보는 말","Do‘kon va oshxonada asqotadi.","이거 뭐예요? 매워요?","Bu nima? Achchiqmi?","저거 뭐예요?","Anavi nima?","TOPIK I"),
X("기가 막히다","Aql bovar qilmaydi","어이없거나 아주 훌륭하다","Hayrat: yaxshi ham, yomon ham.","맛이 기가 막혀요!","Mazasi zo‘r ekan!","기가 막혀서 말이 안 나와요.","Hayronlikdan gapirolmayapman."),
X("부탁드립니다","Iltimos qilaman","정중하게 요청하는 말","Rasmiy iltimos va xat oxirida.","잘 부탁드립니다.","Yaxshi munosabatda bo‘lasiz degan umiddaman.","확인 부탁드립니다.","Tekshirib bering, iltimos.","TOPIK I"),
X("발목을 잡다","Oyog‘idan tortmoq","일을 방해하다","Biror narsa rivojlanishga to‘sqinlik qilganda.","영어 점수가 발목을 잡았다.","Ingliz tili bali pand berdi.","과거가 발목을 잡을 수 있다.","O‘tmish xalaqit berishi mumkin."),
X("몸살이 나다","Tanasi qaqshab kasal bo‘lmoq","피곤해서 온몸이 아프다","Charchoqdan isitma va og‘riq bo‘lganda.","무리해서 몸살이 났어요.","O‘zimni zo‘riqtirib kasal bo‘ldim.","몸살 약 있어요?","Shamollash dorisi bormi?"),
X("앞뒤가 맞다","Gapi bir-biriga to‘g‘ri kelmoq","말에 논리가 있다","Ko‘pincha inkorda: 안 맞다.","그 말은 앞뒤가 안 맞아요.","Bu gap bir-biriga to‘g‘ri kelmayapti.","앞뒤가 맞게 써야 해요.","Mantiqli yozish kerak."),
X("덕분에 잘 지내요","Sizning sharofatingiz bilan yaxshiman","안부에 답하는 말","“Yaxshimisiz?” savoliga muloyim javob.","네, 덕분에 잘 지내요.","Ha, rahmat, yaxshi yuribman.","덕분에 합격했어요.","Sizning yordamingiz bilan o‘tdim.","TOPIK I"),
X("손꼽아 기다리다","Intizorlik bilan kutmoq","날짜를 세며 기다리다","Bayram, natija yoki safarni kutganda.","방학을 손꼽아 기다려요.","Ta’tilni intizor kutyapman.","결과를 손꼽아 기다렸다.","Natijani sabrsiz kutdim."),
X("식은 죽 먹기","Juda oson ish","아주 쉬운 일","누워서 떡 먹기 bilan bir xil ma’noda.","이 문제는 식은 죽 먹기예요.","Bu savol juda oson.","한글 읽기는 이제 식은 죽 먹기예요.","Endi hangul o‘qish juda oson."),
X("내려 주세요","Tushirib qo‘ying","차에서 내리게 해 달라는 말","Taksida asqotadi.","저기 앞에서 내려 주세요.","Ana u yerda tushirib qo‘ying.","여기서 내려 주세요.","Shu yerda tushiring.","TOPIK I"),
X("골치가 아프다","Bosh og‘rig‘i bo‘lmoq (muammo)","해결이 어려워 괴롭다","Qiyin muammo haqida.","서류 때문에 골치가 아파요.","Hujjat masalasi boshimni qotiryapti.","골치 아픈 문제예요.","Murakkab muammo."),
X("한턱내다","Mehmon qilmoq","좋은 일에 음식을 사다","Yaxshi xabar bo‘lsa, do‘stlarni siylaganda.","합격하면 한턱낼게요.","O‘tsam, o‘zim mehmon qilaman.","월급날이니까 한턱내!","Oylik kuni — bir siylang!"),
X("뜬눈으로 밤을 새우다","Mijja qoqmay tong ottirmoq","한숨도 못 자다","Xavotir yoki hayajondan uxlay olmaganda.","걱정돼서 뜬눈으로 밤을 새웠어요.","Xavotirdan mijja qoqmadim.","발표 전날 뜬눈으로 새웠어.","Taqdimot oldidan uxlamadim."),
X("데워 주세요","Isitib bering","음식을 따뜻하게 해 달라는 말","편의점da ovqat olganda.","이거 데워 주세요.","Buni isitib bering.","전자레인지에 데워도 돼요?","Mikroto‘lqinda isitsam bo‘ladimi?","TOPIK I"),
X("눈치가 빠르다","Fahmi o‘tkir","분위기를 빨리 알아차리다","Aytmasdan vaziyatni tushunadigan odam.","그 친구는 눈치가 빨라요.","U do‘stim juda ziyrak.","눈치 빠르게 도와줬어요.","Darrov sezib yordam berdi."),
X("발걸음이 가볍다","Qadami yengil","기분이 좋다","Ish yaxshi tugab, ko‘ngil xursand bo‘lganda.","시험이 끝나서 발걸음이 가볍다.","Imtihon tugadi, ko‘nglim yengil.","집에 가는 발걸음이 가벼웠다.","Uyga xursand qaytdim."),
X("기대가 크다","Umid katta","많이 바라다","Kutilayotgan narsa haqida.","새 학기 기대가 커요.","Yangi semestrdan umidim katta.","기대가 크면 실망도 크다.","Umid katta bo‘lsa, xafalik ham katta."),
X("몇 시에 문 열어요?","Soat nechada ochiladi?","영업 시간을 묻는 말","Do‘kon, bank, kutubxonada.","내일 몇 시에 문 열어요?","Ertaga soat nechada ochiladi?","몇 시에 문 닫아요?","Soat nechada yopiladi?","TOPIK I"),
X("고생 끝에 낙이 온다","Mehnatning tagi rohat","힘든 일 뒤에 좋은 일이 온다","Qiynalayotgan odamga dalda.","조금만 참아. 고생 끝에 낙이 온다.","Sal chida, mehnatning tagi rohat.","고생 끝에 낙이 온다더니 합격했어.","Aytganday, mehnatdan keyin o‘tdim."),
X("눈앞이 캄캄하다","Ko‘z oldi qorong‘i bo‘lmoq","어떻게 할지 모르겠다","Nima qilishni bilmay qolganda.","지갑을 잃어버려 눈앞이 캄캄했어요.","Hamyonni yo‘qotib, esim og‘ib qoldi.","처음엔 눈앞이 캄캄했어.","Boshida nima qilishni bilmadim."),
X("마음이 놓이다","Ko‘ngli joyiga tushmoq","걱정이 없어지다","Xavotir o‘tib ketganda.","연락을 받고 마음이 놓였어요.","Xabar olib ko‘nglim joyiga tushdi.","이제야 마음이 놓여요.","Endi tinchlandim."),
]
# (tag, 제목, 본문)
STUDY=[
("grammar","-(으)ㄹ수록","Ma’nosi: qancha …sa, shuncha …\n\n📝 한국어는 배울수록 재미있어요.\n— Koreys tili o‘rgangan sari qiziq.\n📝 많이 읽을수록 빨라져요.\n— Qancha ko‘p o‘qisangiz, shuncha tezlashasiz."),
("grammar","-느라고","Ma’nosi: …ish bilan band bo‘lib (natija yomon).\n\n📝 게임하느라고 숙제를 못 했어요.\n— O‘yin bilan band bo‘lib, vazifani qilolmadim.\n\n❗ Ikki gapda ham egasi bitta bo‘ladi."),
("grammar","-(으)ㄴ/는 셈이다","Ma’nosi: …gan hisob.\n\n📝 열 문제 중 아홉 개를 맞혔으니 다 맞힌 셈이에요.\n— 10 tadan 9 ta to‘g‘ri, hammasini topgan hisob."),
("word","-증 (證) — guvohnoma","📌 학생증 — talaba guvohnomasi\n📌 신분증 — shaxsni tasdiqlovchi hujjat\n📌 면허증 — guvohnoma (haydovchilik)\n📌 외국인등록증 — chet ellik ID kartasi\n\n증 ko‘rsangiz, “hujjat” deb tushuning."),
("word","-실 (室) — xona","📌 교실 — sinfxona\n📌 사무실 — ofis\n📌 화장실 — hojatxona\n📌 휴게실 — dam olish xonasi\n📌 대기실 — kutish xonasi"),
("word","신청 · 접수 · 등록","📌 신청 — ariza berish\n📌 접수 — qabul qilish\n📌 등록 — ro‘yxatdan o‘tkazish\n\n📝 시험 접수가 시작됐어요.\n— Imtihonga qabul boshlandi."),
("tip","쓰기 52 — bog‘lovchini toping","㉠ dan oldingi so‘z javobni aytib beradi.\n\n• 그러나 → teskari fikr yozing\n• 따라서 → xulosa: -아/어야 한다\n• 왜냐하면 → -기 때문이다\n\n“왜냐하면” bo‘lsa, oxiri doim 때문이다."),
("tip","듣기 — javoblarni oldindan o‘qing","Audio boshlanishidan oldin 4 ta javobga qarang.\n\n1️⃣ Takrorlangan so‘zni belgilang\n2️⃣ Kim, qayerda ekanini taxmin qiling\n3️⃣ Keyin tinglang\n\nShunda bir marta eshitish ham yetadi."),
("tip","Xato daftari","Xato qilgan savolni o‘chirmang.\n\n✏️ 3 narsa yozing:\n• savol\n• nega xato qildim\n• to‘g‘ri qoida\n\nImtihondan oldin faqat shu daftarni o‘qing."),
]
def Q(tag,q,ans,opts,note): return (tag,dict(question=q,answer=ans,options=[ans]+opts,note_uz=note))
FUN=[
Q("emoji","🍚 + 🔒 = ?  Koreyscha qaysi so‘z?","밥솥",["밥그릇","김밥","밥상"],"밥솥 = guruch pishirgich (bosim bilan yopiladi)."),
Q("emoji","👂 + 🔔 = ?  Koreyscha qaysi so‘z?","귀걸이",["목걸이","반지","팔찌"],"귀 (quloq) + 걸이 (ilgich) = sirg‘a."),
Q("emoji","✋ + 👕 = ?  Koreyscha qaysi so‘z?","손수건",["장갑","목도리","앞치마"],"손수건 = dastro‘mol."),
Q("emoji","🔥 + 🚗 = ?  Koreyscha qaysi so‘z?","소방차",["구급차","경찰차","트럭"],"소방차 = o‘t o‘chirish mashinasi."),
Q("emoji","👄 + 🧴 = ?  Koreyscha qaysi so‘z?","립밤",["치약","비누","샴푸"],"립밤 = lab balzami. Qishda asqotadi."),
Q("emoji","🌙 + 🗓 = ?  Koreyscha qaysi so‘z?","달력",["시계","일기","수첩"],"달 (oy) + 력 = taqvim."),
Q("culture","Koreyada Yangi yil kuni kattalarga ta’zim qilinsa, nima beriladi?","세뱃돈",["축의금","용돈","월급"],"세배 (ta’zim) qilgan bolaga 세뱃돈 beriladi."),
Q("culture","Koreyada lift ichida ba’zan 4-qavat qanday yoziladi?","F",["X","0","A"],"4 (사) “o‘lim” so‘zi bilan bir xil eshitiladi."),
Q("culture","Koreyada ovqatlanayotganda qaysi biri odobsizlik?","Qoshiqni guruchga tik sanchish",["Qoshiq bilan sho‘rva ichish","Banchanni bo‘lishib yeyish","Kattalardan keyin boshlash"],"Tik sanchish marosim ovqatini eslatadi."),
Q("culture","Koreyada ko‘chib o‘tganda mehmonlar nima sovg‘a qiladi?","Kir yuvish kukuni yoki qog‘oz",["Soat","Poyabzal","Pichoq"],"Ko‘pik va uzun o‘ram — omad ko‘payishi ramzi."),
Q("culture","Kattadan narsa olayotganda qanday olinadi?","Ikki qo‘llab",["Chap qo‘lda","Bir barmoq bilan","Orqaga qarab"],"Ikki qo‘l = hurmat belgisi."),
Q("culture","Koreyada 119 ga qachon qo‘ng‘iroq qilinadi?","Yong‘in va tez yordam",["Viza savoli","Bank masalasi","Pochta"],"112 — politsiya, 119 — yong‘in va tez yordam."),
]
def D(tag,e,m,b,a,au): return (tag,dict(expr_ko=e,meaning_uz=m,body_uz=b,examples=[{"ko":a,"uz":au}]))
FUN_TXT=[
D("real","대박","zo‘r-ku! / yo‘g‘-e!","Darslikda: 정말 놀랍습니다.\nHayotda: 대박!\n\nDo‘stlar orasida ishlatiladi, rasmiy joyda emas.","대박, 진짜 합격했어?","Yo‘g‘-e, rostdan o‘tdingmi?"),
D("real","배고파 죽겠어","ochimdan o‘lyapman","Darslikda: 배가 많이 고픕니다.\nHayotda: 배고파 죽겠어.\n\n-아/어 죽겠다 = juda ham.","더워 죽겠어.","Issiqdan o‘ldim."),
D("real","잠깐만","bir sekund","Darslikda: 잠시만 기다려 주십시오.\nHayotda: 잠깐만!\n\nKattalarga: 잠시만요.","잠깐만, 지금 갈게.","Bir sekund, hozir boraman."),
D("proverb","가는 말이 고와야 오는 말이 곱다","yaxshi gapga yaxshi javob","O‘zbekchada: “Yaxshi gap bilan ilon inidan chiqar” ga yaqin.\n\nO‘zingiz muloyim bo‘lsangiz, javob ham muloyim bo‘ladi.","친구에게도 좋게 말해. 가는 말이 고와야지.","Do‘stingga ham yaxshi gapir."),
D("proverb","천 리 길도 한 걸음부터","uzoq yo‘l ham bir qadamdan boshlanadi","Har qanday katta ish kichik qadamdan boshlanadi.\n\nHar kuni 10 ta so‘z — bir yilda 3 650 ta.","오늘 단어 열 개부터 외워. 천 리 길도 한 걸음부터야.","Bugun 10 ta so‘zdan boshla."),
D("proverb","백 번 듣는 것보다 한 번 보는 것이 낫다","yuz eshitgandan bir ko‘rgan yaxshi","O‘zbekcha maqol bilan aynan bir xil!\n\nHanjasi: 백문이 불여일견.","직접 가 봐. 한 번 보는 게 낫지.","O‘zing borib ko‘r."),
]
def B(q,a,b): return ("balance",dict(question=q,options=[a,b]))
def FD(place,body): return ("food",dict(question=place,body_ko=body))
JOIN=[
B("Koreyada qishda nima qilasiz?","♨️ 찜질방","⛷ 스키장"),
B("Do‘stingiz bilan qayerda dars qilasiz?","☕ 카페","📚 도서관"),
B("Qaysi birini tanlaysiz?","🏫 기숙사 (yotoqxona)","🏠 원룸 (ijara xona)"),
FD("카페","아메리카노 | 2,000원\n카페라테 | 3,000원\n딸기 스무디 | 4,500원\n치즈케이크 | 5,000원"),
FD("치킨집","후라이드 치킨 | 18,000원\n양념 치킨 | 19,000원\n치즈볼 | 5,000원\n콜라 | 2,000원"),
FD("중국집","짜장면 | 7,000원\n짬뽕 | 8,000원\n볶음밥 | 8,000원\n군만두 | 6,000원"),
]
# (번호, 한국어 문제, 모범답안)
W51=[
("제목: 동아리 모임 시간 변경\n동아리 회원 여러분, 안녕하세요?\n이번 주 금요일 모임은 6시에 ( ㉠ ).\n그런데 그 시간에 방을 쓸 수 없게 되었습니다.\n그래서 7시로 ( ㉡ ).","㉠ 시작하기로 했습니다 / 하려고 했습니다\n㉡ 바꾸려고 합니다 / 변경하겠습니다"),
("선생님, 안녕하세요? 저는 알리입니다.\n내일 병원에 가야 해서 수업에 ( ㉠ ).\n죄송하지만 숙제를 이메일로 ( ㉡ )?\n답장 기다리겠습니다.","㉠ 못 갈 것 같습니다\n㉡ 보내도 될까요"),
("[분실물 안내]\n어제 3층 화장실에서 검은색 우산을 ( ㉠ ).\n우산을 잃어버린 분은 1층 사무실로 ( ㉡ ).","㉠ 주웠습니다 / 발견했습니다\n㉡ 오시기 바랍니다 / 와 주세요"),
("제목: 중고 책상 팝니다\n다음 달에 고향으로 ( ㉠ ) 책상을 팔려고 합니다.\n산 지 6개월밖에 안 돼서 아주 ( ㉡ ).\n관심 있는 분은 연락 주세요.","㉠ 돌아가게 되어서\n㉡ 깨끗합니다"),
("수미 씨, 생일 축하해요!\n파티에 꼭 가고 싶었는데 일이 생겨서 ( ㉠ ).\n대신 선물을 준비했으니까 다음에 만나면 ( ㉡ ).","㉠ 못 가게 됐어요\n㉡ 드릴게요"),
("[엘리베이터 점검 안내]\n내일 오전 9시부터 12시까지 점검을 ( ㉠ ).\n이 시간에는 엘리베이터를 사용할 수 없으니 계단을 ( ㉡ ).","㉠ 합니다 / 할 예정입니다\n㉡ 이용해 주시기 바랍니다"),
]
W52=[
("물은 우리 몸에 꼭 필요하다. 그런데 물을 ( ㉠ ) 사람이 많다. 물이 부족하면 쉽게 피곤해진다. 따라서 목이 마르지 않아도 물을 자주 ( ㉡ ).","㉠ 충분히 마시지 않는\n㉡ 마시는 것이 좋다"),
("사람들은 처음 만난 사람의 인상을 오래 기억한다. 첫인상이 좋지 않으면 그것을 ( ㉠ ) 쉽지 않다. 그러므로 처음 만날 때는 행동에 ( ㉡ ).","㉠ 바꾸기가\n㉡ 신경을 써야 한다"),
("요즘 종이컵 대신 개인 컵을 쓰는 사람이 늘고 있다. 왜냐하면 일회용품을 많이 쓰면 ( ㉠ ) 때문이다. 작은 습관이 환경을 ( ㉡ ) 수 있다.","㉠ 환경이 오염되기\n㉡ 지킬"),
("무슨 일이든지 처음부터 잘하는 사람은 거의 없다. 실패를 하면서 ( ㉠ ). 그러니까 실수를 했다고 해서 바로 ( ㉡ ) 안 된다.","㉠ 배우게 된다\n㉡ 포기해서는"),
("운동을 하면 기분이 좋아진다고 한다. 그러나 운동을 지나치게 많이 하면 오히려 건강이 ( ㉠ ). 따라서 자신의 몸에 맞게 운동을 ( ㉡ ).","㉠ 나빠질 수 있다\n㉡ 해야 한다"),
("책을 빨리 읽는 것이 항상 좋은 것은 아니다. 빨리 읽으면 내용을 ( ㉠ ) 수 있기 때문이다. 중요한 책은 천천히 ( ㉡ ) 좋다.","㉠ 제대로 이해하지 못할\n㉡ 읽는 것이"),
]
