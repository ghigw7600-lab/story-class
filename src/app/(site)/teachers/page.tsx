import type { Metadata } from "next";
import { TEACHERS } from "@/lib/site";
import V from "../V";

export const metadata: Metadata = { title: "강사 소개" };

// 강사 정보 게시 (학원법: 강사 인적사항 게시)
export default function Teachers() {
  return (
    <>
      <section className="s-page-head">
        <div className="s-in">
          <h1>강사 소개</h1>
          <p>모든 강사는 학원법에 따른 강사 자격과 성범죄·아동학대 관련 범죄 경력 조회를 마친 뒤 수업을 맡습니다.</p>
        </div>
      </section>
      <div className="s-body">
        <div className="s-in">
          <div className="s-teachers">
            {TEACHERS.map((t, i) => (
              <article className="s-teacher" key={i}>
                <h2><V v={t.name} need={`강사 ${i + 1} 이름`} /></h2>
                <p className="subj">{t.subject}</p>
                <dl className="s-info">
                  <div><dt>최종 학력</dt><dd><V v={t.education} need="학력" /></dd></div>
                  <div><dt>자격</dt><dd><V v={t.license} need="자격 (예: 한국어교원 2급)" /></dd></div>
                  <div><dt>주요 경력</dt><dd><V v={t.career} need="경력" /></dd></div>
                </dl>
              </article>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
