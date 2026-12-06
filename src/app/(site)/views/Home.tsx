import Link from "next/link";
import { SITE, COURSES, BOT, botLink, channelLink, type Lang } from "@/lib/site";
import { upcomingExams, recentPosts } from "@/lib/sitefeed";
import V from "../V";
import { Sched, Fee, Cap, day } from "./fmt";

// 공개 홈페이지 첫 화면 (한국어 / 우즈벡어) — 우즈벡어 문구는 현지인 확인 필요
const c0 = COURSES[0];
const T = {
  ko: {
    eyebrow: "우즈베키스탄 학생을 위한 원격학원",
    h1a: "실시간 온라인", h1b: "한국어·TOPIK 수업",
    lead: `${SITE.brand}는 Zoom 실시간 수업으로 한국어와 TOPIK을 가르칩니다. 수강 신청, 출석, 수업 안내는 텔레그램 하나로 이어집니다.`,
    cta: "텔레그램으로 수강 신청", cta2: "교습과정·교습비 보기",
    facts: [["수업 방식", "Zoom 실시간 화상 수업"], ["수업 시간", `주 ${c0.perWeek}회 · 회당 ${c0.minutes}분`], ["신청·출석", `텔레그램 봇 @${BOT}`], ["운영", `${SITE.bizBrand} (한국 유학 컨설팅)`]],
    flowH: "수업은 이렇게 진행됩니다", flowP: "회원가입이나 비밀번호 없이 텔레그램 계정으로 신청부터 수업 입장까지 할 수 있습니다.",
    steps: [
      ["반 선택·신청", "텔레그램 봇에서 신청을 받는 반을 고르고, 여권 영문 이름을 입력해 신청합니다."],
      ["교습비 납부", "학원 명의 계좌로 교습비를 보내고 입금 확인 사진을 봇에 올리면, 확인 후 수강이 확정됩니다."],
      ["실시간 수업", "수업 시간에 [수업 들어가기]를 누르면 Zoom 수업에 입장하고, 출석이 자동으로 기록됩니다."],
      ["복습·시험 준비", "텔레그램 채널과 봇 자료실에서 기출 해설, 쓰기 연습, 시험 일정 안내를 받습니다."],
    ],
    courseH: "교습과정", courseP: "교습비는 관할 교육지원청에 등록한 금액이며, 게시된 금액 외에 다른 비용을 받지 않습니다.",
    target: "대상", cap: "정원", more: "교습과정 상세와 환불 기준 보기",
    examH: "TOPIK 시험 일정 (우즈베키스탄)", examP: "타슈켄트 한국교육원 공지를 기준으로 정리합니다. ‘예상’은 아직 공식 발표 전인 일정입니다.",
    cols: ["시험", "시험일", "접수 기간", "상태"], official: "공식 확인", guess: "예상", tbd: "발표 전",
    examEmpty: "다음 시험 일정이 발표되면 이곳과 텔레그램 채널에 안내합니다.",
    postH: "텔레그램 채널 최신 학습 글", postP: `채널 @${SITE.telegramChannel}에 매일 표현·문법·쓰기 연습·기출 해설이 올라옵니다.`,
    postEmpty: "채널에서 매일 새 학습 글을 볼 수 있습니다.", sub: "채널 구독하기",
    cat: { words: "어휘·표현", writing: "쓰기", tests: "기출 해설", guide: "TOPIK 팁" } as Record<string, string>,
  },
  uz: {
    eyebrow: "O‘zbekistonlik o‘quvchilar uchun onlayn o‘quv markazi",
    h1a: "Jonli onlayn", h1b: "koreys tili va TOPIK darslari",
    lead: `${SITE.brand} Zoom orqali jonli darslarda koreys tili va TOPIKni o‘rgatadi. Darsga yozilish, davomat va dars haqidagi xabarlar — hammasi bitta Telegramda.`,
    cta: "Telegram orqali darsga yozilish", cta2: "Dastur va narxni ko‘rish",
    facts: [["Dars formati", "Zoom orqali jonli dars"], ["Dars vaqti", `haftasiga ${c0.perWeek} marta · ${c0.minutes} daqiqadan`], ["Yozilish va davomat", `Telegram bot @${BOT}`], ["Tashkilotchi", `${SITE.bizBrand} (Koreyada o‘qish bo‘yicha konsalting)`]],
    flowH: "Darslar qanday o‘tadi", flowP: "Ro‘yxatdan o‘tish yoki parol shart emas — yozilishdan darsga kirishgacha hammasi Telegram akkauntingiz orqali.",
    steps: [
      ["Guruhni tanlang", "Telegram botda qabul ochiq guruhni tanlang va pasportdagi ismingizni lotin harflarida yozib yuboring."],
      ["To‘lov", "Dars to‘lovini markaz hisob raqamiga o‘tkazing va to‘lov chekini botga yuboring. Tasdiqlangandan keyin joyingiz band qilinadi."],
      ["Jonli dars", "Dars vaqtida [Darsga kirish] tugmasini bosing — Zoom darsiga kirasiz, davomat avtomatik belgilanadi."],
      ["Takrorlash va imtihonga tayyorgarlik", "Telegram kanal va botdagi materiallar bo‘limida TOPIK savollari tahlili, yozish mashqlari va imtihon sanalarini topasiz."],
    ],
    courseH: "Dasturlar", courseP: "Dars narxi ta’lim boshqarmasida ro‘yxatdan o‘tkazilgan narx. Undan tashqari hech qanday qo‘shimcha to‘lov olinmaydi.",
    target: "Kimlar uchun", cap: "Joylar", more: "Dastur tafsilotlari va pulni qaytarish tartibi",
    examH: "TOPIK imtihon sanalari (O‘zbekiston)", examP: "Toshkentdagi Koreya ta’lim markazi e’lonlari asosida. “Taxminiy” — hali rasmiy e’lon qilinmagan sana.",
    cols: ["Imtihon", "Sana", "Ro‘yxatdan o‘tish", "Holati"], official: "Rasmiy", guess: "Taxminiy", tbd: "e’lon qilinmagan",
    examEmpty: "Keyingi imtihon sanalari e’lon qilinishi bilan shu yerda va Telegram kanalimizda xabar beramiz.",
    postH: "Telegram kanalimizdagi so‘nggi darslar", postP: `@${SITE.telegramChannel} kanalida har kuni iboralar, grammatika, yozish mashqlari va TOPIK savollari tahlili chiqadi.`,
    postEmpty: "Kanalimizda har kuni yangi darslar chiqadi.", sub: "Kanalga obuna bo‘lish",
    cat: { words: "So‘z va iboralar", writing: "Yozish", tests: "TOPIK savollari", guide: "Maslahatlar" } as Record<string, string>,
  },
};

export default async function Home({ lang }: { lang: Lang }) {
  const t = T[lang];
  const p = lang === "uz" ? "/uz" : "";
  const [exams, posts] = await Promise.all([upcomingExams(), recentPosts()]);
  return (
    <>
      <section className="s-hero">
        <div className="s-in">
          <div>
            <p className="s-eyebrow">{t.eyebrow}</p>
            <h1>{t.h1a}<br /><span className={lang === "ko" ? "s-nobr" : undefined}>{t.h1b}</span></h1>
            <p className="lead">{t.lead}</p>
            <div className="s-cta">
              <a className="s-btn primary" href={botLink()}>{t.cta}</a>
              <Link className="s-btn" href={`${p}/courses`}>{t.cta2}</Link>
            </div>
          </div>
          <dl className="s-facts">
            {t.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="s-sec" aria-labelledby="flow">
        <div className="s-in">
          <div className="s-sec-head">
            <h2 id="flow">{t.flowH}</h2>
            <p>{t.flowP}</p>
          </div>
          <ol className="s-steps">
            {t.steps.map(([h, d]) => <li key={h}><h3>{h}</h3><p>{d}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="s-sec alt" aria-labelledby="courses">
        <div className="s-in">
          <div className="s-sec-head">
            <h2 id="courses">{t.courseH}</h2>
            <p>{t.courseP}</p>
          </div>
          <div className="s-courses">
            {COURSES.map((c, i) => (
              <div className="s-course" key={i}>
                <div>
                  <h3><V v={c.name[lang]} need="과정 이름" /></h3>
                  <p className="meta">{t.target} <V v={c.target[lang]} need="대상" /> · {t.cap} <Cap c={c} lang={lang} /></p>
                </div>
                <p className="desc"><V v={c.content[lang]} need="교습 내용" /></p>
                <p className="fee">
                  <Fee c={c} lang={lang} />
                  <small><Sched c={c} lang={lang} /></small>
                </p>
              </div>
            ))}
          </div>
          <p className="s-more"><Link className="s-link" href={`${p}/courses`}>{t.more}</Link></p>
        </div>
      </section>

      <section className="s-sec" aria-labelledby="exams">
        <div className="s-in">
          <div className="s-sec-head">
            <h2 id="exams">{t.examH}</h2>
            <p>{t.examP}</p>
          </div>
          {exams.length === 0 ? (
            <p className="s-empty">{t.examEmpty}</p>
          ) : (
            <div className="s-tablewrap">
              <table className="s-table">
                <thead><tr>{t.cols.map((c) => <th scope="col" key={c}>{c}</th>)}</tr></thead>
                <tbody>
                  {exams.map((e) => (
                    <tr key={e.id}>
                      <th scope="row">{e.name}{e.place ? <span className="s-sub">{e.place}</span> : null}</th>
                      <td className="s-strong">{day(e.exam_date, lang)}</td>
                      <td>{e.reg_start && e.reg_end ? `${day(e.reg_start, lang)} ~ ${day(e.reg_end, lang)}` : t.tbd}</td>
                      <td><span className={e.confirmed ? "s-tag ok" : "s-tag"}>{e.confirmed ? t.official : t.guess}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="s-sec alt" aria-labelledby="posts">
        <div className="s-in">
          <div className="s-sec-head">
            <h2 id="posts">{t.postH}</h2>
            <p>{t.postP}</p>
          </div>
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
