import Link from "next/link";
import { SITE, COURSES, BOT, botLink, channelLink, won, type Lang } from "@/lib/site";
import { recentPosts } from "@/lib/sitefeed";
import LessonPlayer from "@/components/LessonPlayer";
import type { Lesson } from "@/lib/lesson";
import sample from "../../../../public/lessons/topik1-g01/lesson.json";
import V from "../V";
import { day } from "./fmt";

// Story TOPIK 첫 화면 (2026-12-10) — 타깃: 국내 어학당 2급 → TOPIK II 3급
// 시안: OneDrive\Desktop\GIEC\STORY CONSULTING\스토리토픽홈페이지시안\index.html
// 우즈벡어 문구는 현지인 확인 필요
const lesson = sample as unknown as Lesson;
const [std, pre] = COURSES;

const T = {
  ko: {
    eyebrow: "어학당 2급 → TOPIK II 3급",
    h1: "먼저 수업을 보고,\n그다음 결정하세요",
    lead: "실제 수업에서 가져온 1분 맛보기입니다. 판서·음성·우즈벡어 설명이 같은 순간에 움직입니다.",
    cta: "텔레그램에서 무료로 시작", cta2: "수강료 보기",
    player: { endTitle: "맛보기 끝", endSub: "정규 과정은 매일 저녁 7시에 이런 강의 15분과 문제 10개, 단어 5개가 도착합니다.", endCta: "수강료 보기" },
    note: "음성: AI 음성 · 내용: 원장 검수 · 이 맛보기의 음성은 임시본입니다",
    dayH: "하루 수업은 이렇게 옵니다", dayP: "매일 저녁 7시(한국 시간), 텔레그램 봇 1:1 대화방과 반 비공개 그룹방으로 그날 수업이 도착합니다.",
    day: [
      ["판서 강의 15분", "챕터 3개로 나눈 AI 강의. 표시는 그 단어를 말하는 순간 그려지고, 어떤 휴대폰에서도 소리가 같습니다."],
      ["문제 10개", "그날 주제로 만든 문제. 바로 채점하고 왜 틀렸는지 알려 줍니다."],
      ["단어 5개", "TOPIK II에 자주 나오는 단어를 예문과 함께."],
      ["모르면 바로 질문", "반 그룹방에서 물으면 원장이 그 자리에서 답합니다. 그룹에서 묻기 어려운 건 원장에게 1:1로 바로 보내면 됩니다."],
    ],
    weekH: "일주일 시간표", weekP: "요일마다 영역이 정해져 있어, 3개월이면 TOPIK II 전 영역을 한 바퀴 돕니다.",
    week: [["월", "문법"], ["화", "듣기"], ["수", "조사·어휘"], ["목", "읽기"], ["금", "쓰기 51·52번"], ["토", "주간 평가 20문항"]],
    live: "그리고 매주 한 번, 한국인 강사가 직접 나와 그 주에 많이 틀린 문제를 풀어 줍니다.",
    tEye: "수업은 누가 만드나요", tName: `${SITE.owner} 원장`,
    tP1: "모든 강의 원고와 문제를 원장이 직접 검수하고 확정합니다. 우즈벡어 설명은 번역기를 돌린 문장이 아니라 처음부터 우즈벡어로 쓴 문장입니다.",
    tNote: "강의 음성은 AI 음성입니다. 그래서 어떤 기기에서도 똑같이 또렷하게 들리고, 판서와 1초도 어긋나지 않습니다.",
    photo: "원장 실제 사진 자리",
    priceH: "수강료", priceP: "결제는 원화(KRW) 계좌이체입니다. 게시된 금액 외에 다른 비용은 받지 않습니다.",
    rec: "추천", perMonth: "/ 월",
    stdList: ["매일 판서 강의 + 문제 10개 + 단어 5개", "토요일 주간 평가", "주 1회 한국인 강사 문제풀이", "반 그룹방 · 원장 1:1 질문"],
    preList: ["Standard의 모든 것", "쓰기(51~54번) 매주 1:1 첨삭", "개인 학습 계획"],
    pickStd: "Standard로 시작", pickPre: "Premium 문의",
    howH: "시작 방법",
    how: [
      ["봇 열기", `텔레그램에서 @${BOT} 을 열고 요금제를 고릅니다.`],
      ["입금 사진 보내기", "학원 계좌로 입금하고 입금 화면 사진을 봇에 보냅니다."],
      ["저녁 7시 첫 수업", "확인되면 그날 저녁 7시부터 수업이 도착합니다."],
    ],
    refund: "환불 기준 보기",
    faqH: "자주 묻는 질문",
    faq: [
      ["몇 급부터 들을 수 있나요?", "어학당 2급을 마쳤거나 TOPIK I 2급 정도면 시작할 수 있습니다. 봇에서 짧은 레벨 확인을 하면 맞는지 알려 드립니다."],
      ["AI 강의면 질문은 어디에 하나요?", "반 그룹방에서 물으면 원장이 직접 답합니다. 그룹에서 묻기 어려운 건 원장에게 1:1로 바로 보내도 됩니다. 자주 나온 질문은 매주 한국인 강사 문제풀이에서 다룹니다."],
      ["휴대폰만으로 공부할 수 있나요?", "네. 휴대폰 기준으로 만들었고, 끊겨도 멈춘 곳부터 이어 볼 수 있습니다."],
      ["환불되나요?", "네. 학원법 시행령 기준에 따라 환불합니다. 자세한 기준은 교습과정 페이지에 있습니다."],
    ],
    postH: "텔레그램 채널 최신 학습 글", postP: `채널 @${SITE.telegramChannel}에 매일 표현·문법·쓰기 연습·기출 해설이 올라옵니다.`,
    postEmpty: "채널에서 매일 새 학습 글을 볼 수 있습니다.", sub: "채널 구독하기",
    cat: { words: "어휘·표현", writing: "쓰기", tests: "기출 해설", guide: "TOPIK 팁" } as Record<string, string>,
  },
  uz: {
    eyebrow: "Til markazida 2-daraja → TOPIK II 3-daraja",
    h1: "Avval darsni koʻring,\nkeyin qaror qiling",
    lead: "Bu — haqiqiy darsimizdan 1 daqiqalik parcha. Doska, ovoz va oʻzbekcha izoh bir vaqtda ketadi.",
    cta: "Telegramda bepul boshlash", cta2: "Narxlarni koʻrish",
    player: { endTitle: "Parcha tugadi", endSub: "Toʻliq dasturda har kuni soat 19:00 da shunday 15 daqiqalik dars, 10 ta savol va 5 ta soʻz keladi.", endCta: "Narxlarni koʻrish" },
    note: "Ovoz: sunʼiy ovoz · Matn: direktor tekshirgan · Bu parchadagi ovoz — vaqtinchalik",
    dayH: "Har kuni nima keladi", dayP: "Har kuni soat 19:00 da (Koreya vaqti) Telegram botdagi shaxsiy chatingizga va guruhingizga oʻsha kunning darsi keladi.",
    day: [
      ["15 daqiqalik doska darsi", "3 qismga boʻlingan AI dars. Belgi soʻz aytilgan zahoti chiziladi, har qanday telefonda ovoz bir xil."],
      ["10 ta savol", "Oʻsha kun mavzusidagi savollar. Darhol tekshiriladi va xato sababi tushuntiriladi."],
      ["5 ta soʻz", "TOPIK II da koʻp chiqadigan soʻzlar — misollar bilan."],
      ["Tushunmasangiz — darhol soʻrang", "Guruhingizda soʻrang — direktor oʻsha yerda javob beradi. Guruhda noqulay boʻlsa, direktorga shaxsan yozing."],
    ],
    weekH: "Haftalik jadval", weekP: "Har kunning oʻz boʻlimi bor — 3 oyda TOPIK II ning barcha boʻlimlarini toʻliq oʻtasiz.",
    week: [["Du", "Grammatika"], ["Se", "Tinglash"], ["Ch", "Qoʻshimchalar va soʻzlar"], ["Pa", "Oʻqish"], ["Ju", "Yozish 51–52"], ["Sh", "Haftalik test, 20 savol"]],
    live: "Va har hafta bir marta koreys oʻqituvchining oʻzi chiqib, oʻsha haftada koʻp xato qilingan savollarni tahlil qiladi.",
    tEye: "Darslarni kim tayyorlaydi", tName: "Choy Yujin — direktor",
    tP1: "Har bir dars matni va savollarni direktorning oʻzi tekshiradi va tasdiqlaydi. Oʻzbekcha izohlar tarjimon dasturdan emas — boshidan oʻzbek tilida yozilgan.",
    tNote: "Darslardagi ovoz — sunʼiy ovoz. Shuning uchun u har qanday qurilmada bir xil va aniq eshitiladi, doska bilan bir soniya ham farq qilmaydi.",
    photo: "Direktorning haqiqiy surati",
    priceH: "Narxlar", priceP: "Toʻlov Koreya vonida (KRW), bank oʻtkazmasi orqali. Koʻrsatilgan narxdan boshqa toʻlov olinmaydi.",
    rec: "Tavsiya", perMonth: "/ oy",
    stdList: ["Har kuni doska darsi + 10 ta savol + 5 ta soʻz", "Shanba kuni haftalik test", "Haftada 1 marta koreys oʻqituvchi bilan tahlil", "Guruhda va direktorga shaxsan savol"],
    preList: ["Standard tarifdagi hamma narsa", "Yozish (51–54): har hafta 1:1 tekshiruv", "Shaxsiy oʻquv reja"],
    pickStd: "Standard bilan boshlash", pickPre: "Premium haqida soʻrash",
    howH: "Qanday boshlanadi",
    how: [
      ["Botni oching", `Telegramda @${BOT} ni oching va tarifni tanlang.`],
      ["Toʻlov chekini yuboring", "Markaz hisob raqamiga toʻlang va toʻlov chekini botga yuboring."],
      ["Soat 19:00 da birinchi dars", "Tasdiqlangandan keyin oʻsha kuni soat 19:00 dan darslar kela boshlaydi."],
    ],
    refund: "Pulni qaytarish tartibi",
    faqH: "Koʻp beriladigan savollar",
    faq: [
      ["Qaysi darajadan boshlasa boʻladi?", "Til markazida 2-darajani tugatgan yoki TOPIK I 2-daraja atrofida boʻlsangiz boshlay olasiz. Botdagi qisqa daraja tekshiruvi sizga mos-mos emasligini aytadi."],
      ["AI dars boʻlsa, savolni kimga beraman?", "Guruhingizda soʻrang — direktorning oʻzi javob beradi. Guruhda noqulay boʻlsa, direktorga shaxsan yozing. Koʻp beriladigan savollar haftalik tahlil darsida koʻriladi."],
      ["Faqat telefon bilan oʻqisa boʻladimi?", "Ha. Darslar telefon uchun qilingan, internet uzilsa ham toʻxtagan joydan davom etasiz."],
      ["Toʻlangan pulni qaytarib olsa boʻladimi?", "Ha, Koreya qonunchiligidagi qoidalar boʻyicha. Batafsil — dastur sahifasida."],
    ],
    postH: "Telegram kanalimizdagi soʻnggi darslar", postP: `@${SITE.telegramChannel} kanalida har kuni iboralar, grammatika, yozish mashqlari va TOPIK savollari tahlili chiqadi.`,
    postEmpty: "Kanalimizda har kuni yangi darslar chiqadi.", sub: "Kanalga obuna boʻlish",
    cat: { words: "Soʻz va iboralar", writing: "Yozish", tests: "TOPIK savollari", guide: "Maslahatlar" } as Record<string, string>,
  },
};

const Check = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
);

export default async function Home({ lang }: { lang: Lang }) {
  const t = T[lang];
  const p = lang === "uz" ? "/uz" : "";
  const posts = await recentPosts();
  const fee = (n: number | null) => (n === null ? null : lang === "ko" ? won(n) : `₩${n.toLocaleString("ru-RU")}`);
  return (
    <>
      <section className="s-top">
        <div className="s-in s-top-grid">
          <div className="s-top-text">
            <p className="s-eyebrow">{t.eyebrow}</p>
            <h1>{t.h1}</h1>
            <p className="lead">{t.lead}</p>
            <div className="s-cta">
              <a className="s-btn primary" href={botLink("start")}>{t.cta}</a>
              <a className="s-link" href="#price">{t.cta2}</a>
            </div>
          </div>
          <LessonPlayer
            lesson={lesson} lang={lang} note={t.note}
            endTitle={t.player.endTitle} endSub={t.player.endSub} endCta={{ href: "#price", label: t.player.endCta }}
          />
        </div>
      </section>

      <section className="s-sec alt" aria-labelledby="day">
        <div className="s-in">
          <div className="s-sec-head"><h2 id="day">{t.dayH}</h2><p>{t.dayP}</p></div>
          <ol className="s-steps">
            {t.day.map(([h, d]) => <li key={h}><h3>{h}</h3><p>{d}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="s-sec" aria-labelledby="week">
        <div className="s-in">
          <div className="s-sec-head"><h2 id="week">{t.weekH}</h2><p>{t.weekP}</p></div>
          <dl className="s-week">
            {t.week.map(([d, s]) => <div key={d}><dt>{d}</dt><dd>{s}</dd></div>)}
          </dl>
          <p className="s-live">{t.live}</p>
        </div>
      </section>

      <section className="s-sec alt" aria-labelledby="who">
        <div className="s-in s-who">
          <div className="s-photo" role="img" aria-label={t.photo}><V v={null} need={t.photo} /></div>
          <div>
            <p className="s-eyebrow">{t.tEye}</p>
            <h2 id="who" className="s-h2">{t.tName}</h2>
            <p className="s-who-p">{t.tP1}</p>
            <p className="s-who-note">{t.tNote}</p>
          </div>
        </div>
      </section>

      <section className="s-sec" id="price" aria-labelledby="priceH">
        <div className="s-in">
          <div className="s-sec-head"><h2 id="priceH">{t.priceH}</h2><p>{t.priceP}</p></div>
          <div className="s-plans">
            <article className="s-plan rec">
              <span className="s-tag ok">{t.rec}</span>
              <h3>Standard</h3>
              <p className="s-price"><b><V v={fee(std.fee)} need="교습비" /></b><span>{t.perMonth}</span></p>
              <ul>{t.stdList.map((x) => <li key={x}><Check /><span>{x}</span></li>)}</ul>
              <a className="s-btn primary" href={botLink("plan_std")}>{t.pickStd}</a>
            </article>
            <article className="s-plan">
              <h3>Premium</h3>
              <p className="s-price"><b><V v={fee(pre.fee)} need="교습비" /></b><span>{t.perMonth}</span></p>
              <ul>{t.preList.map((x) => <li key={x}><Check /><span>{x}</span></li>)}</ul>
              <a className="s-btn" href={botLink("plan_pre")}>{t.pickPre}</a>
            </article>
          </div>
          <h3 className="s-h3">{t.howH}</h3>
          <ol className="s-how">
            {t.how.map(([h, d]) => <li key={h}><div><h4>{h}</h4><p>{d}</p></div></li>)}
          </ol>
          <p className="s-more"><Link className="s-link" href={`${p}/courses#refund`}>{t.refund}</Link></p>
        </div>
      </section>

      <section className="s-sec alt" aria-labelledby="faq">
        <div className="s-in s-narrow">
          <h2 id="faq" className="s-h2 s-faq-h">{t.faqH}</h2>
          {t.faq.map(([q, a]) => <details className="s-faq" key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>

      <section className="s-sec" aria-labelledby="posts">
        <div className="s-in">
          <div className="s-sec-head"><h2 id="posts">{t.postH}</h2><p>{t.postP}</p></div>
          {posts.length === 0 ? (
            <p className="s-empty">{t.postEmpty}</p>
          ) : (
            <ul className="s-posts">
              {posts.map((x) => (
                <li key={x.id}>
                  <a href={x.url} target="_blank" rel="noopener noreferrer">
                    <span className="ttl">{x.title}</span>
                    <span className="meta">{t.cat[x.category] ?? ""} · {day(x.created_at.slice(0, 10), lang)}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="s-more"><a className="s-link" href={channelLink()} target="_blank" rel="noopener noreferrer">{t.sub} @{SITE.telegramChannel}</a></p>
        </div>
      </section>
    </>
  );
}
