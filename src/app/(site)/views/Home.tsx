import Link from "next/link";
import { SITE, COURSES, channelLink, won, type Lang } from "@/lib/site";
import { recentPosts, upcomingExams } from "@/lib/sitefeed";
import { tashkentToday } from "@/lib/exams";
import LessonPlayer from "@/components/LessonPlayer";
import type { Lesson } from "@/lib/lesson";
import sample from "../../../../public/lessons/topik2-reason01/lesson.json";
import V from "../V";
import { day } from "./fmt";

// Story TOPIK 첫 화면 (2026-12-12 재개편, 대표 선택 'A + B의 D-day') — 주인공 = 실제 판서 강의, 그 아래 한 줄 = 다음 TOPIK까지 D-day.
// 노선도 컨셉은 폐기(근거 없는 무작위 컨셉이었음). 경위: docs/작업기록.md 2026-12-12. 기준 문서: PRODUCT.md · DESIGN.md
// 우즈벡어 문구는 현지인 확인 필요
const lesson = sample as unknown as Lesson;
const [std] = COURSES;
const PREVIEW = { ch: 1, t: 99 }; // 재생 전 칠판 = 2번째 챕터 끝 장면(결과에 따라 고르는 이유 표현 3개)

const T = {
  ko: {
    h1: "어학당 2급을 위한\n매일 15분 TOPIK II 판서 강의",
    lead: "매일 저녁 7시, 강의 15분 · 문제 10개 · 단어 5개. 설명은 번역이 아니라 처음부터 우즈벡어로 썼습니다.",
    perMonthShort: "/ 월", goal: "12주 목표", goalTo: "3급", cta: "수강 신청",
    exam: (d: string, name: string, n: number) => `다음 TOPIK ${d} (${name}) · D-${n}`,
    examSub: (n: number) => (n >= 84 ? "지금 시작하면 시험 전에 12주 과정이 끝납니다." : `시험까지 ${Math.floor(n / 7)}주. 오늘 시작하면 남은 기간을 매일 수업으로 채웁니다.`),
    level: "내 수준 먼저 확인 (무료 · 20문항 · 약 6분)",
    player: { endTitle: "맛보기 끝", endSub: "정규 과정은 매일 저녁 7시에 이런 강의 15분과 문제 10개, 단어 5개가 도착합니다.", endCta: "수강료 보기" },
    note: "음성: AI 음성 · 내용: 원장 검수 · 이 맛보기의 음성은 임시본입니다",
    dayH: "하루 수업은 이렇게 옵니다",
    dayP: "매일 저녁 7시(한국 시간)에 그날 수업이 강의실과 텔레그램 봇, 반 그룹방에 함께 도착합니다.",
    day: [
      ["판서 강의 15분", "표시는 그 단어를 말하는 순간 그려집니다. AI 음성이라 어떤 휴대폰에서도 또렷하게 들립니다."],
      ["문제 10개", "그날 주제로 만든 문제입니다. 바로 채점하고, 틀린 이유를 우즈벡어로 알려 줍니다."],
      ["단어 5개", "TOPIK II에 자주 나오는 단어를 예문과 함께 익힙니다."],
    ],
    ask: "모르는 건 반 그룹방에서 물어보세요. 원장이 직접 답합니다. 그룹에서 묻기 어려우면 원장에게 1:1로 보내도 됩니다.",
    weekH: "일주일 시간표",
    weekP: "요일마다 영역이 정해져 있어, 12주면 TOPIK II 전 영역을 고르게 훈련합니다.",
    week: [["월", "문법"], ["화", "듣기"], ["수", "조사·어휘"], ["목", "읽기"], ["금", "쓰기 51·52번"], ["토", "주간 평가 20문항"]],
    whoH: "모든 수업은 원장이 검수합니다",
    whoAlt: `${SITE.owner} 원장`,
    whoCred: `${SITE.owner} 원장 · 정교사 자격`,
    whoP: `강의 원고와 문제는 ${SITE.owner} 원장이 하나하나 확인한 뒤에만 나갑니다. 우즈벡어 설명은 번역기를 돌린 문장이 아니라 처음부터 우즈벡어로 쓴 문장입니다.`,
    whoNote: "강의 음성은 AI 음성입니다. 그래서 판서와 1초도 어긋나지 않습니다.",
    priceH: "수강료",
    priceP: "결제는 원화(KRW) 계좌이체입니다. 게시된 금액 외에 다른 비용은 받지 않습니다.",
    perMonth: "/ 월",
    stdList: ["매일 판서 강의 + 문제 10개 + 단어 5개", "토요일 주간 평가", "틀린 문제 다시 풀기(오답노트)", "반 그룹방 · 원장 1:1 질문"],
    pickStd: "수강 신청",
    pre: "Premium", preSoon: "준비 중입니다. 열리면 채널에서 먼저 알려 드립니다.",
    howH: "신청은 3단계, 로그인 전에 미리 보세요",
    how: [
      ["신청하고 입금", "[수강 신청]을 누르고 텔레그램으로 로그인한 뒤, 안내된 계좌로 입금합니다."],
      ["입금 사진 올리기", "입금 화면을 찍어 신청 화면에 올립니다. 따로 연락할 필요는 없습니다."],
      ["원장 확인 → 강의실 열림", "보통 하루 안에 확인됩니다. 열리면 텔레그램으로 알려 드리고, 그날 19시 수업부터 들을 수 있습니다."],
    ],
    refund: "환불 기준 보기",
    faqH: "자주 묻는 질문",
    faq: [
      ["몇 급부터 들을 수 있나요?", "어학당 2급을 마쳤거나 TOPIK I 2급 정도면 시작할 수 있습니다. 수준 테스트(20문항, 약 6분)로 바로 확인해 보세요."],
      ["19시에 못 들으면요?", "지난 수업은 강의실에 그대로 남아 있어, 편한 시간에 언제든 들을 수 있습니다."],
      ["휴대폰만으로 공부할 수 있나요?", "네. 휴대폰 기준으로 만들었고, 끊겨도 멈춘 곳부터 이어 볼 수 있습니다."],
      ["환불되나요?", "네. 학원법 시행령 기준에 따라 환불합니다. 자세한 기준은 교습과정 페이지에 있습니다."],
    ],
    postH: "텔레그램 채널 최신 학습 글",
    postP: `채널 @${SITE.telegramChannel}에 매일 표현·문법·쓰기 연습·기출 해설이 올라옵니다.`,
    postEmpty: "채널에서 매일 새 학습 글을 볼 수 있습니다.", sub: "채널 구독하기",
    finH: "12주 뒤 3급을 목표로,\n지금 시작해 보세요",
    finP: "내 수준이 먼저 궁금하면 무료 수준 테스트(20문항, 약 6분)부터 해 보세요.",
    finLevel: "무료 수준 테스트",
    cat: { words: "어휘·표현", writing: "쓰기", tests: "기출 해설", guide: "TOPIK 팁" } as Record<string, string>,
  },
  uz: {
    h1: "Har kuni 15 daqiqalik TOPIK II doska darsi",
    lead: "Til markazida 2‑darajani oʻqiyotganlar uchun. Har kuni soat 19:00 da: dars, 10 ta savol, 5 ta soʻz. Izohlar tarjima emas, boshidan oʻzbek tilida yozilgan.",
    perMonthShort: "/ oy", goal: "12 haftalik maqsad", goalTo: "3-daraja", cta: "Darsga yozilish",
    exam: (d: string, name: string, n: number) => `Keyingi TOPIK ${d} (${name}) · ${n} kun qoldi`,
    examSub: (n: number) => (n >= 84 ? "Hozir boshlasangiz, 12 haftalik kurs imtihondan oldin tugaydi." : `Imtihongacha ${Math.floor(n / 7)} hafta. Bugun boshlasangiz, qolgan vaqtni har kungi dars bilan toʻldirasiz.`),
    level: "Avval darajangizni bilib oling (bepul · 20 savol · 6 daqiqa)",
    player: { endTitle: "Parcha tugadi", endSub: "Toʻliq dasturda har kuni soat 19:00 da shunday 15 daqiqalik dars, 10 ta savol va 5 ta soʻz keladi.", endCta: "Narxni koʻrish" },
    note: "Ovoz: sunʼiy ovoz · Matn: direktor tekshirgan · Bu parchadagi ovoz — vaqtinchalik",
    dayH: "Har kuni nima keladi",
    dayP: "Har kuni soat 19:00 da (Koreya vaqti) oʻsha kunning darsi saytdagi dars xonasiga, Telegram botga va guruhingizga keladi.",
    day: [
      ["15 daqiqalik doska darsi", "Belgi soʻz aytilgan zahoti chiziladi. Sunʼiy ovoz — har qanday telefonda aniq eshitiladi."],
      ["10 ta savol", "Oʻsha kun mavzusidagi savollar. Darhol tekshiriladi va xato sababi oʻzbekcha tushuntiriladi."],
      ["5 ta soʻz", "TOPIK II da koʻp chiqadigan soʻzlar — misollar bilan."],
    ],
    ask: "Tushunmagan joyingizni guruhda soʻrang — direktorning oʻzi javob beradi. Guruhda noqulay boʻlsa, direktorga shaxsan yozing.",
    weekH: "Haftalik jadval",
    weekP: "Har kunning oʻz boʻlimi bor — 12 haftada TOPIK II ning barcha boʻlimlarini teng mashq qilasiz.",
    week: [["Du", "Grammatika"], ["Se", "Tinglash"], ["Ch", "Qoʻshimchalar va soʻzlar"], ["Pa", "Oʻqish"], ["Ju", "Yozish 51–52"], ["Sh", "Haftalik test, 20 savol"]],
    whoH: "Har bir darsni direktor tekshiradi",
    whoAlt: "Direktor Choy Yujin",
    whoCred: "Choy Yujin — direktor, Koreya davlat oʻqituvchilik guvohnomasi (정교사) egasi",
    whoP: "Dars matni va savollar direktor Choy Yujin bittama-bitta tekshirgandan keyingina chiqadi. Oʻzbekcha izohlar tarjima dasturidan emas — boshidan oʻzbek tilida yozilgan.",
    whoNote: "Darsdagi ovoz — sunʼiy ovoz. Shuning uchun doska bilan bir soniya ham farq qilmaydi.",
    priceH: "Narx",
    priceP: "Toʻlov Koreya vonida (KRW), bank oʻtkazmasi orqali. Koʻrsatilgan narxdan boshqa toʻlov olinmaydi.",
    perMonth: "/ oy",
    stdList: ["Har kuni doska darsi + 10 ta savol + 5 ta soʻz", "Shanba kuni haftalik test", "Xato savollarni qayta ishlash", "Guruhda va direktorga shaxsan savol"],
    pickStd: "Darsga yozilish",
    pre: "Premium", preSoon: "Tayyorlanmoqda. Ochilganda birinchi boʻlib kanalda xabar beramiz.",
    howH: "Yozilish 3 qadam — oldindan koʻrib qoʻying",
    how: [
      ["Yoziling va toʻlang", "[Darsga yozilish] tugmasini bosing, Telegram orqali kiring va koʻrsatilgan hisobga toʻlang."],
      ["Toʻlov chekini yuklang", "Toʻlov ekranini rasmga olib, yozilish sahifasiga yuklang. Alohida yozishingiz shart emas."],
      ["Direktor tasdiqlaydi → dars xonasi ochiladi", "Odatda bir kun ichida. Ochilganda Telegramda xabar beramiz — oʻsha kungi 19:00 darsidan boshlaysiz."],
    ],
    refund: "Pulni qaytarish tartibi",
    faqH: "Koʻp beriladigan savollar",
    faq: [
      ["Qaysi darajadan boshlasa boʻladi?", "Til markazida 2-darajani tugatgan yoki TOPIK I 2-daraja atrofida boʻlsangiz boshlay olasiz. Daraja testi (20 savol, taxminan 6 daqiqa) bilan hoziroq tekshirib koʻring."],
      ["19:00 da ulgurmasam-chi?", "Oʻtgan darslar dars xonasida turadi — oʻzingizga qulay vaqtda istalgancha koʻrasiz."],
      ["Faqat telefon bilan oʻqisa boʻladimi?", "Ha. Darslar telefon uchun qilingan, internet uzilsa ham toʻxtagan joydan davom etasiz."],
      ["Toʻlangan pulni qaytarib olsa boʻladimi?", "Ha, Koreya qonunchiligidagi qoidalar boʻyicha. Batafsil — dastur sahifasida."],
    ],
    postH: "Telegram kanalimizdagi soʻnggi darslar",
    postP: `@${SITE.telegramChannel} kanalida har kuni iboralar, grammatika, yozish mashqlari va TOPIK savollari tahlili chiqadi.`,
    postEmpty: "Kanalimizda har kuni yangi darslar chiqadi.", sub: "Kanalga obuna boʻlish",
    finH: "12 haftada 3-daraja —\nhoziroq boshlang",
    finP: "Avval darajangizni bilmoqchi boʻlsangiz, bepul daraja testidan boshlang (20 savol, taxminan 6 daqiqa).",
    finLevel: "Bepul daraja testi",
    cat: { words: "Soʻz va iboralar", writing: "Yozish", tests: "TOPIK savollari", guide: "Maslahatlar" } as Record<string, string>,
  },
};

// 채널 글 제목 앞 이모지는 빼고 보여 줌 (이모지를 아이콘 대신 쓰지 않기 — DESIGN.md, 12-12 검수 F12)
const noEmoji = (s: string) => s.replace(/^[\p{Extended_Pictographic}\u{FE0F}\u{200D}\s]+/u, "").trim() || s;

const UZ_MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const uzDay = (d: string) => `${+d.slice(8, 10)}-${UZ_MONTHS[+d.slice(5, 7) - 1]}`;

// 하루 수업 판 안의 화면 조각 — 실제 수업 화면(판서 · 문제 · 단어)을 줄여 그린 것
const UI = [
  <div className="ui-board" key="b" lang="ko"><span>비가 <span className="c">오니까</span> 우산을 쓰세요.</span><span className="y">뒤가 '-세요'로 끝나면 '-(으)니까'를 써요.</span></div>,
  <div className="ui-card" key="q" lang="ko"><div className="ui-top">3 / 10<span className="ui-bar"><i /></span></div><p className="ui-q">비가 많이 (&nbsp;&nbsp;&nbsp;) 우산을 가져가세요.</p><div className="ui-ch"><span>와서</span><span className="ok">오니까 ✓</span></div></div>,
  <div className="ui-card" key="w"><div className="ui-w"><b lang="ko">놓치다</b><span lang="uz">ulgurmay qolmoq</span></div><div className="ui-w"><b lang="ko">덕분</b><span lang="uz">tufayli</span></div></div>,
];

const Check = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
);

export default async function Home({ lang }: { lang: Lang }) {
  const t = T[lang];
  const p = lang === "uz" ? "/uz" : "";
  const [posts, exams] = await Promise.all([recentPosts(), upcomingExams(6)]);
  // 다음 TOPIK: 확정된 일정 중 가장 가까운 것 (관리 [📅 시험]에서 넣은 exam_events). 없으면 줄을 안 보여 줌.
  const ex = exams.find((e) => e.confirmed) ?? null;
  const dd = ex ? Math.round((Date.parse(`${ex.exam_date}T00:00:00Z`) - Date.parse(`${tashkentToday()}T00:00:00Z`)) / 86400_000) : -1;
  const exDate = ex ? (lang === "ko" ? `${+ex.exam_date.slice(5, 7)}월 ${+ex.exam_date.slice(8, 10)}일` : uzDay(ex.exam_date)) : "";
  const fee = (n: number | null) => (n === null ? null : lang === "ko" ? won(n) : `₩${n.toLocaleString("ru-RU")}`);
  return (
    <>
      <section className="s-top">
        <div className="s-in s-top-text">
          <h1>{t.h1}</h1>
          <p className="lead">{t.lead}</p>
          <p className="s-top-facts">
            <span><b>{fee(std.fee)}</b> {t.perMonthShort}</span>
            <span>{t.goal} <b className="to">{t.goalTo}</b></span>
          </p>
          {ex && dd >= 0 ? (
            <p className="s-top-exam"><b>{t.exam(exDate, ex.name, dd)}</b><span>{t.examSub(dd)}</span></p>
          ) : null}
          <div className="s-top-act">
            <a className="s-btn primary" href="#price">{t.cta}</a>
            <Link className="s-link" href={`${p}/level`}>{t.level}</Link>
          </div>
        </div>
        {/* 첫 화면 (12-15, 대표 "Hallmark 첫 화면처럼"): 실제 학생 화면을 부채꼴로 — 가운데 = 바로 들어 보는 판서 강의 */}
        <div className="s-fan">
          <img className="s-fan-card desk l2" src="/home/lesson.webp" width={1200} height={750} alt={lang === "ko" ? "수업 화면: 문제 먼저 풀기" : "Dars sahifasi: avval savollar"} />
          <img className="s-fan-card phone l1" src="/home/class.webp" width={390} height={780} alt={lang === "ko" ? "휴대폰 강의실 화면" : "Telefondagi dars xonasi"} />
          <div className="s-fan-main">
            <LessonPlayer
              lesson={lesson} lang={lang} note={t.note} compact preview={PREVIEW}
              endTitle={t.player.endTitle} endSub={t.player.endSub} endCta={{ href: "#price", label: t.player.endCta }}
            />
          </div>
          <img className="s-fan-card phone r1" src="/home/quiz.webp" width={390} height={780} alt={lang === "ko" ? "TOPIK 형식 문제와 해설" : "TOPIK savoli va izohi"} />
          <img className="s-fan-card desk r2" src="/home/words.webp" width={1200} height={750} alt={lang === "ko" ? "오늘의 단어 5개" : "Bugungi 5 ta so‘z"} />
        </div>
      </section>

      <section className="s-sec alt" aria-labelledby="who">
        <div className="s-in">
          <div className="s-sec-head c"><h2 id="who">{t.whoH}</h2></div>
          <div className="s-card s-who">
            <img className="s-who-ph" src="/brand/director.jpg" width={560} height={700} alt={t.whoAlt} loading="lazy" />
            <div>
              <p className="s-who-cred">{t.whoCred}</p>
              <p className="s-who-p">{t.whoP}</p>
              <p className="s-who-note">{t.whoNote}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="s-sec" id="day" aria-labelledby="dayH">
        <div className="s-in">
          <div className="s-sec-head c"><h2 id="dayH">{t.dayH}</h2><p>{t.dayP}</p></div>
          <ol className="s-feat">
            {t.day.map(([h, d], i) => <li key={h}><div><h3>{h}</h3><p>{d}</p></div><div className="ui" aria-hidden="true">{UI[i]}</div></li>)}
          </ol>
          <p className="s-ask">{t.ask}</p>
        </div>
      </section>

      <section className="s-sec alt" aria-labelledby="week">
        <div className="s-in">
          <div className="s-sec-head c"><h2 id="week">{t.weekH}</h2><p>{t.weekP}</p></div>
          <dl className="s-week">
            {t.week.map(([d, s]) => <div key={d}><dt>{d}</dt><dd>{s}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="s-sec" id="price" aria-labelledby="priceH">
        <div className="s-in">
          <div className="s-sec-head c"><h2 id="priceH">{t.priceH}</h2><p>{t.priceP}</p></div>
          <div className="s-plans">
            <article className="s-plan rec s-card">
              <h3>Standard</h3>
              <p className="s-price"><b><V v={fee(std.fee)} need="교습비" /></b><span>{t.perMonth}</span></p>
              <ul>{t.stdList.map((x) => <li key={x}><Check /><span>{x}</span></li>)}</ul>
              <a className="s-btn primary" href="/home?plan=std">{t.pickStd}</a>
            </article>
            <div className="s-plan-soon">
              <h3>{t.pre}</h3>
              <p>{t.preSoon}</p>
            </div>
          </div>
          <h3 className="s-h3 c">{t.howH}</h3>
          <ol className="s-how">
            {t.how.map(([h, d]) => <li key={h}><div><h4>{h}</h4><p>{d}</p></div></li>)}
          </ol>
          <p className="s-more c"><Link className="s-link" href={`${p}/courses#refund`}>{t.refund}</Link></p>
        </div>
      </section>

      <section className="s-sec alt" aria-labelledby="faq">
        <div className="s-in">
          <div className="s-sec-head c"><h2 id="faq">{t.faqH}</h2></div>
          <div className="s-card s-faqs">
            {t.faq.map(([q, a]) => <details className="s-faq" key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </div>
      </section>

      {lang === "uz" ? (
        <section className="s-sec" aria-labelledby="posts">
          <div className="s-in">
            <div className="s-sec-head c"><h2 id="posts">{t.postH}</h2><p>{t.postP}</p></div>
            {posts.length === 0 ? (
              <p className="s-empty">{t.postEmpty}</p>
            ) : (
              <ul className="s-posts">
                {posts.map((x) => (
                  <li key={x.id}>
                    <a href={x.url} target="_blank" rel="noopener noreferrer">
                      <span className="ttl">{noEmoji(x.title)}</span>
                      <span className="meta">{t.cat[x.category] ?? ""} · {day(x.created_at.slice(0, 10), lang)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : null}

      <section className={`s-sec s-final${lang === "uz" ? " alt" : ""}`} aria-labelledby="fin">
        <div className="s-in">
          <h2 id="fin">{t.finH}</h2>
          <p>{t.finP}</p>
          <div className="acts">
            <a className="s-btn primary" href="#price">{t.cta}</a>
            <Link className="s-link" href={`${p}/level`}>{t.finLevel}</Link>
            <a className="s-link" href={channelLink()} target="_blank" rel="noopener noreferrer">{t.sub} @{SITE.telegramChannel}</a>
          </div>
        </div>
      </section>
    </>
  );
}
