import { SITE, type Lang } from "@/lib/site";
import V from "../V";

// 학원 소개 · 원격교습 운영 환경 · 학원 정보 — 우즈벡어 문구는 현지인 확인 필요
const T = {
  ko: {
    h1: "학원 소개",
    lead: `${SITE.brand}는 한국 유학을 준비하는 우즈베키스탄 학생에게 온라인으로 한국어와 TOPIK을 가르치는 원격학원입니다.`,
    whyH: "설립 목적",
    why: [
      `우즈베키스탄에는 한국 유학을 원하는 학생이 많지만, 한국인 강사에게 체계적으로 배울 기회는 부족합니다. 운영사 ${SITE.bizBrand}는 중앙아시아 학생의 한국 대학 어학연수(D-4)·학위과정(D-2) 진학을 도우며 이 문제를 직접 보아 왔고, 학생이 자기 나라에서 한국 수업을 듣고 TOPIK을 준비할 수 있도록 원격학원을 열었습니다.`,
      "교습 대상은 한국어를 배우려는 외국인 학습자입니다. 수업에서는 시험 준비와 함께 한국 유학 생활에 필요한 한국어와 예절도 다룹니다. 학생 화면과 안내는 우즈베크어로 제공합니다.",
    ],
    envH: "원격교습 운영 환경",
    envCols: ["구분", "내용"],
    env: [
      ["온라인 강의", "매일 19시(한국 시간) 강의실에 AI 판서 강의(미리 만든 음성 + 음성에 맞춰 움직이는 판서, 원장 검수)와 문제·단어를 공개"],
      ["수강 관리 시스템", "이 홈페이지와 연결된 수강 관리 프로그램(자체 개발): 수강 신청, 입금 확인, 수강생 명단, 출석부, 수업 기록"],
      ["수강생 본인 확인", "텔레그램 계정 인증(서명 확인)으로 로그인 — 수강생 본인만 자기 수업에 입장"],
      ["학습 기록", "강의를 들은 위치(진도)와 문제 결과를 자동 기록해 수강생별로 보관"],
      ["서버·데이터", "Vercel(웹 서버, 서울 지역) · Supabase(데이터베이스, 서울 지역), 수강생 정보는 암호화 통신으로만 주고받음"],
      ["학습 자료·안내", `텔레그램 채널 @${SITE.telegramChannel} · 수업 봇 자료실 · 홈페이지 시험 일정`],
    ],
    infoH: "학원 정보",
    name: "학원 명칭", reg: "학원 등록번호", regPending: "등록 신청 중", office: "관할 교육지원청", founder: "설립·운영자", biz: "상호", bizNo: "사업자등록번호",
    contactH: "오시는 길·문의", addr: "주소", phone: "전화", email: "이메일",
    visit: "수업은 모두 온라인으로 진행하며, 사무실 방문 상담은 미리 연락해 주세요.",
  },
  uz: {
    h1: "Biz haqimizda",
    lead: `${SITE.brand} — Koreyada o‘qishga tayyorlanayotgan o‘zbekistonlik o‘quvchilarga onlayn darslarda koreys tili va TOPIKni o‘rgatadigan o‘quv markazi.`,
    whyH: "Nega ochildik",
    why: [
      `O‘zbekistonda Koreyada o‘qimoqchi bo‘lgan yoshlar ko‘p, lekin koreys o‘qituvchidan tizimli o‘rganish imkoniyati kam. ${SITE.bizBrand} Markaziy Osiyolik o‘quvchilarga Koreya universitetlari qoshidagi til o‘rgatish markazlari (D-4) va bakalavr, magistratura (D-2) dasturlariga kirishda yordam beradi. Shu ish davomida bu muammoni o‘z ko‘zimiz bilan ko‘rdik va o‘quvchilar o‘z yurtida turib koreys darslarida qatnashishi va TOPIKka tayyorlanishi uchun onlayn markaz ochdik.`,
      "Darslarda imtihonga tayyorgarlik bilan birga Koreyada o‘qish va yashash uchun kerak bo‘ladigan til va odob-axloq qoidalari ham o‘rgatiladi.",
    ],
    envH: "Onlayn darslar qanday tashkil qilingan",
    envCols: ["Bo‘lim", "Tafsilot"],
    env: [
      ["Onlayn dars", "Har kuni soat 19:00 da (Koreya vaqti) darsxonada direktor tekshirgan AI doska darsi, savollar va so‘zlar ochiladi"],
      ["O‘quvchilarni boshqarish tizimi", "Sayt bilan bog‘langan o‘z dasturimiz: yozilish, to‘lovni tasdiqlash, o‘quvchilar ro‘yxati, davomat, dars tarixi"],
      ["Shaxsni tasdiqlash", "Telegram akkaunt orqali kirish — darsga faqat o‘quvchining o‘zi kira oladi"],
      ["O‘qish tarixi", "Darsning qayergacha ko‘rilgani va savollar natijasi avtomatik saqlanadi"],
      ["Server va ma’lumotlar", "Vercel (veb-server, Seul) · Supabase (ma’lumotlar bazasi, Seul), ma’lumotlar faqat shifrlangan aloqa orqali uzatiladi"],
      ["Materiallar va xabarlar", `Telegram kanal @${SITE.telegramChannel} · botdagi materiallar bo‘limi · saytdagi imtihon sanalari`],
    ],
    infoH: "Markaz ma’lumotlari",
    name: "Nomi", reg: "Ro‘yxat raqami", regPending: "Ro‘yxatdan o‘tkazish jarayonida", office: "Nazorat qiluvchi ta’lim boshqarmasi", founder: "Rahbar", biz: "Kompaniya", bizNo: "Biznes raqami",
    contactH: "Manzil va aloqa", addr: "Manzil (Koreya)", phone: "Telefon", email: "Email",
    visit: "Barcha darslar onlayn o‘tadi. Ofisga kelmoqchi bo‘lsangiz, oldindan xabar bering.",
  },
};

export default function About({ lang }: { lang: Lang }) {
  const t = T[lang];
  const name = lang === "uz" ? SITE.academyNameUz : SITE.academyName;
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
          <h2>{t.whyH}</h2>
          <div className="s-prose">{t.why.map((x) => <p key={x}>{x}</p>)}</div>

          <h2>{t.envH}</h2>
          <div className="s-tablewrap">
            <table className="s-table small">
              <thead><tr>{t.envCols.map((c) => <th scope="col" key={c}>{c}</th>)}</tr></thead>
              <tbody>{t.env.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td></tr>)}</tbody>
            </table>
          </div>

          <h2>{t.infoH}</h2>
          <dl className="s-info">
            <div><dt>{t.name}</dt><dd><V v={name} need="학원 이름" /></dd></div>
            <div><dt>{t.reg}</dt><dd>{SITE.regNo || t.regPending}</dd></div>
            <div><dt>{t.office}</dt><dd>{SITE.office}</dd></div>
            <div><dt>{t.founder}</dt><dd>{SITE.owner}</dd></div>
            <div><dt>{t.biz}</dt><dd>{SITE.bizName} ({SITE.bizBrand})</dd></div>
            <div><dt>{t.bizNo}</dt><dd>{SITE.bizNo}</dd></div>
          </dl>

          <h2>{t.contactH}</h2>
          <dl className="s-info">
            <div><dt>{t.addr}</dt><dd><V v={SITE.address} need="주소" /></dd></div>
            <div><dt>{t.phone}</dt><dd><V v={SITE.phone} need="전화" /></dd></div>
            <div><dt>{t.email}</dt><dd><V v={SITE.email} need="이메일" /></dd></div>
          </dl>
          <p className="s-note">{t.visit}</p>
        </div>
      </div>
    </>
  );
}
