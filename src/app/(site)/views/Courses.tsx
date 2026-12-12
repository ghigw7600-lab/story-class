import { SITE, COURSES, botLink, type Lang } from "@/lib/site";
import V from "../V";
import { Sched, Total, Fee, Cap } from "./fmt";

// 교습과정 · 교습비 게시 · 환불 기준 — 학원 규정(시작 전 전액·시작 후 남은 기간, 2026-12-12 대표) + 법정 기준 [별표 4] 함께 게시. 우즈벡어 문구는 현지인 확인 필요
const T = {
  ko: {
    h1: "교습과정·교습비",
    lead: `모든 수업은 온라인으로 진행합니다. 매일 19시(한국 시간)에 원장이 검수한 AI 판서 강의와 문제·단어가 강의실에 열립니다. 교습비는 ${SITE.office}에 등록한 금액입니다.`,
    tableH: "교습과정과 교습비",
    cols: ["과정", "대상", "교습 내용", "기간·시간", "정원", "교습비"],
    notes: ["교재비·자료비 등 기타 경비는 받지 않습니다. 학습 자료는 텔레그램 봇 자료실에서 무료로 제공합니다.", "게시된 교습비를 넘는 금액을 받지 않습니다."],
    payH: "수강 신청과 납부",
    pay: [
      <>텔레그램 봇(<a className="s-link" href={botLink()} key="b">수강 신청 열기</a>)에서 신청을 받는 반을 고릅니다.</>,
      "여권 영문 이름을 입력하고 신청합니다. 전화번호는 선택 사항입니다.",
      "학원 명의 계좌로 교습비를 보낸 뒤(국내 계좌이체 또는 해외송금) 입금 확인 사진을 봇에 올립니다.",
      "학원이 입금을 확인하면 봇으로 알림이 가고, 그때부터 강의실이 열립니다.",
    ],
    payNote: "교습비는 학원 명의 계좌로만 받습니다. 개인 명의 계좌나 현지 대리인을 통한 납부는 받지 않습니다.",
    ruleH: "출석과 수업 규칙",
    rules: [
      "강의실은 수강생 본인의 텔레그램 계정으로만 들어갈 수 있으며, 계정이나 강의를 다른 사람과 나눠 쓸 수 없습니다.",
      "강의는 열린 뒤 언제든 다시 볼 수 있고, 들은 위치(진도)와 문제 결과가 자동으로 기록됩니다.",
      "강의 화면과 자료의 무단 녹화·배포는 금지됩니다.",
    ],
    refundH: "환불 기준",
    refundP: "수업 시작 전에는 낸 교습비 전액을, 수업 시작 후에는 그달의 남은 기간만큼 날짜로 계산해 돌려드립니다. 환불은 사유가 생긴 날부터 5일 안에 처리합니다.",
    lawP: "위 규정은 아래 법정 기준(「학원의 설립·운영 및 과외교습에 관한 법률」 제18조, 같은 법 시행령 제18조 [별표 4])보다 수강생에게 유리하며, 어떤 경우에도 법정 기준보다 적게 돌려드리지 않습니다.",
    selfH: "법정 기준: 수강생이 수강을 그만두는 경우",
    selfCols: ["교습기간 1개월 이내", "돌려드리는 금액"],
    selfRows: [["교습 시작 전", "이미 낸 교습비 전액"], ["총 교습시간의 1/3이 지나기 전", "이미 낸 교습비의 2/3"], ["총 교습시간의 1/2이 지나기 전", "이미 낸 교습비의 1/2"], ["총 교습시간의 1/2이 지난 뒤", "돌려드리지 않음"]],
    selfNote: "교습기간이 1개월을 넘는 경우: 그만두는 사유가 생긴 달은 위 기준으로 계산하고, 남은 달의 교습비는 전액 돌려드립니다. 총 교습시간은 교습기간 중 실제 수업 시간을 말합니다.",
    acadH: "학원 사정으로 수업을 할 수 없는 경우",
    acadP: "폐강, 강사 사정, 학원 등록 말소·교습 정지 등 학원 사정으로 수업을 할 수 없게 되면, 수업을 할 수 없게 된 날부터 남은 기간의 교습비를 일할 계산해 돌려드립니다. 교습 시작 전 폐강하면 전액을 돌려드립니다.",
    askH: "환불 신청",
    ask: (e: React.ReactNode, ph: React.ReactNode) => <>텔레그램 봇 또는 이메일({e}), 전화({ph})로 신청할 수 있습니다. 환불 관련 분쟁은 {SITE.office}에 조정을 요청할 수 있습니다.</>,
  },
  uz: {
    h1: "Dastur va narx",
    lead: "Barcha darslar onlayn. Har kuni soat 19:00 da (Koreya vaqti) direktor tekshirgan AI doska darsi, savollar va so‘zlar darsxonada ochiladi. Dars narxi Koreya ta’lim boshqarmasida ro‘yxatdan o‘tkazilgan narx.",
    tableH: "Dasturlar va narxlar",
    cols: ["Dastur", "Kimlar uchun", "Dars mazmuni", "Muddat va vaqt", "Joylar", "Narxi"],
    notes: ["Darslik yoki material uchun alohida to‘lov olinmaydi — barcha materiallar Telegram botda bepul.", "E’lon qilingan narxdan ortiq to‘lov olinmaydi."],
    payH: "Darsga yozilish va to‘lov",
    pay: [
      <>Telegram botda (<a className="s-link" href={botLink()} key="b">botni ochish</a>) qabul ochiq guruhni tanlang.</>,
      "Pasportdagi ismingizni lotin harflarida yozing. Telefon raqami — ixtiyoriy.",
      "Dars to‘lovini markaz nomidagi hisob raqamiga o‘tkazing (Koreya ichidan bank o‘tkazmasi yoki xalqaro pul o‘tkazmasi) va to‘lov chekini botga yuboring.",
      "To‘lov tasdiqlangach, botga xabar keladi va darsxona ochiladi.",
    ],
    payNote: "To‘lov faqat markaz nomidagi hisob raqamiga qabul qilinadi. Shaxsiy kartalar yoki vositachilar orqali to‘lov qabul qilinmaydi.",
    ruleH: "Davomat va dars qoidalari",
    rules: [
      "Darsxonaga faqat o‘z Telegram akkauntingiz orqali kirasiz. Akkaunt yoki darslarni boshqalar bilan bo‘lishmang.",
      "Dars ochilgandan keyin uni istalgan vaqtda qayta ko‘rishingiz mumkin; qayergacha ko‘rganingiz va savollar natijasi avtomatik saqlanadi.",
      "Darslar va materiallarni ruxsatsiz yozib olish va tarqatish taqiqlanadi.",
    ],
    refundH: "Pulni qaytarish tartibi",
    refundP: "Darslar boshlanishidan oldin to‘langan summaning hammasi, darslar boshlangandan keyin esa oyning qolgan kunlari uchun kunbay hisoblab qaytariladi. Pul sabab yuzaga kelgan kundan boshlab 5 kun ichida qaytariladi.",
    lawP: "Bu qoida quyidagi qonuniy tartibdan (Koreya Respublikasining xususiy o‘quv markazlari to‘g‘risidagi qonuni, 18-modda va ijro qarori, 4-ilova) o‘quvchi uchun qulayroq. Hech qachon qonuniy tartibdan kam qaytarilmaydi.",
    selfH: "Qonuniy tartib: o‘quvchi darsni to‘xtatsa",
    selfCols: ["O‘quv muddati 1 oygacha bo‘lsa", "Qaytariladigan summa"],
    selfRows: [["Darslar boshlanishidan oldin", "To‘langan summaning hammasi"], ["Umumiy dars vaqtining 1/3 qismi o‘tmasdan", "To‘langan summaning 2/3 qismi"], ["Umumiy dars vaqtining 1/2 qismi o‘tmasdan", "To‘langan summaning 1/2 qismi"], ["Umumiy dars vaqtining 1/2 qismi o‘tgandan keyin", "Qaytarilmaydi"]],
    selfNote: "O‘quv muddati 1 oydan ko‘p bo‘lsa: to‘xtatish sababi yuzaga kelgan oy uchun yuqoridagi tartib qo‘llanadi, qolgan oylar uchun to‘lov to‘liq qaytariladi.",
    acadH: "Markaz sababli darslar o‘tmasa",
    acadP: "Guruh yopilsa, o‘qituvchi sababli yoki markaz faoliyati to‘xtatilsa, dars o‘tib bo‘lmaydigan kundan boshlab qolgan kunlar uchun to‘lov kunbay hisoblab qaytariladi. Darslar boshlanishidan oldin guruh yopilsa, to‘lov to‘liq qaytariladi.",
    askH: "Pulni qaytarish uchun murojaat",
    ask: (e: React.ReactNode, ph: React.ReactNode) => <>Telegram bot, email ({e}) yoki telefon ({ph}) orqali murojaat qilishingiz mumkin.</>,
  },
};

export default function Courses({ lang }: { lang: Lang }) {
  const t = T[lang];
  return (
    <>
      <section className="s-page-head">
        <div className="s-in">
          <h1>{t.h1}</h1>
          <p>{t.lead}</p>
        </div>
      </section>

      <div className="s-body">
        <div className="s-in">
          <h2>{t.tableH}</h2>
          <div className="s-tablewrap">
            <table className="s-table">
              <thead><tr>{t.cols.map((c) => <th scope="col" key={c}>{c}</th>)}</tr></thead>
              <tbody>
                {COURSES.map((c, i) => (
                  <tr key={i}>
                    <th scope="row"><V v={c.name[lang]} need="과정 이름" /></th>
                    <td><V v={c.target[lang]} need="대상" /></td>
                    <td><V v={c.content[lang]} need="교습 내용" /></td>
                    <td><Sched c={c} lang={lang} /><span className="s-sub"><Total c={c} lang={lang} /></span></td>
                    <td className="num"><Cap c={c} lang={lang} /></td>
                    <td className="money"><Fee c={c} lang={lang} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="s-note">{t.notes.map((n) => <li key={n}>{n}</li>)}</ul>

          <h2>{t.payH}</h2>
          <div className="s-prose">
            <ol>{t.pay.map((x, i) => <li key={i}>{x}</li>)}</ol>
            <p className="s-note">{t.payNote}</p>
          </div>

          <h2>{t.ruleH}</h2>
          <div className="s-prose">
            <ul>{t.rules.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>

          <h2 id="refund">{t.refundH}</h2>
          <div className="s-prose"><p>{t.refundP}</p><p className="s-note">{t.lawP}</p></div>

          <h3>{t.selfH}</h3>
          <div className="s-tablewrap">
            <table className="s-table small">
              <thead><tr>{t.selfCols.map((c) => <th scope="col" key={c}>{c}</th>)}</tr></thead>
              <tbody>{t.selfRows.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="s-note">{t.selfNote}</p>

          <h3>{t.acadH}</h3>
          <div className="s-prose"><p>{t.acadP}</p></div>

          <h3>{t.askH}</h3>
          <div className="s-prose">
            <p>{t.ask(<V v={SITE.email} need="이메일" />, <V v={SITE.phone} need="전화" />)}</p>
          </div>
        </div>
      </div>
    </>
  );
}
