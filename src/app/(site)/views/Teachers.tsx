import { TEACHERS, type Lang } from "@/lib/site";
import V from "../V";

// 강사 정보 게시 (학원법: 강사 인적사항 게시) — 우즈벡어 문구는 현지인 확인 필요
const T = {
  ko: {
    h1: "강사 소개",
    lead: "모든 강사는 학원법에 따른 강사 자격과 성범죄·아동학대 관련 범죄 경력 조회를 마친 뒤 수업을 맡습니다.",
    edu: "최종 학력", lic: "자격", career: "주요 경력", name: (i: number) => `강사 ${i + 1} 이름`,
  },
  uz: {
    h1: "O‘qituvchilar",
    lead: "Barcha o‘qituvchilarimiz Koreya qonunchiligi bo‘yicha o‘qituvchilik malakasi va sudlanmaganlik tekshiruvidan o‘tgan.",
    edu: "Ma’lumoti", lic: "Malakasi", career: "Ish tajribasi", name: (i: number) => `강사 ${i + 1} 이름`,
  },
};

export default function Teachers({ lang }: { lang: Lang }) {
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
          <div className="s-teachers">
            {TEACHERS.map((x, i) => (
              <article className="s-teacher" key={i}>
                {x.photo && <img className="s-teacher-ph" src={x.photo} width={560} height={700} alt={x.name} loading="lazy" />}
                <h2><V v={x.name} need={t.name(i)} /></h2>
                <p className="subj"><V v={x.subject[lang]} need="담당 과정" /></p>
                <dl className="s-info">
                  <div><dt>{t.edu}</dt><dd><V v={x.education} need="학력" /></dd></div>
                  <div><dt>{t.lic}</dt><dd><V v={x.license} need="자격 (예: 한국어교원 2급)" /></dd></div>
                  <div><dt>{t.career}</dt><dd><V v={x.career} need="경력" /></dd></div>
                </dl>
              </article>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
