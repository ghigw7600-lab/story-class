import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import V from "../../V";

export const metadata: Metadata = { title: "개인정보처리방침" };

// 개인정보처리방침 — 실제 저장하는 항목(people·bot_users·enrollments·attendance·입금 사진) 기준으로 작성
export default function Privacy() {
  return (
    <>
      <section className="s-page-head">
        <div className="s-in">
          <h1>개인정보처리방침</h1>
          <p><V v={SITE.academyName} need="학원 이름" />(이하 &lsquo;학원&rsquo;)은 「개인정보 보호법」에 따라 수강생의 개인정보를 보호하고, 관련 고충을 빠르게 처리하기 위해 다음과 같이 처리방침을 둡니다.</p>
        </div>
      </section>
      <div className="s-body">
        <div className="s-in s-prose">
          <h2>1. 처리하는 개인정보 항목</h2>
          <div className="s-tablewrap">
            <table className="s-table small">
              <thead><tr><th scope="col">구분</th><th scope="col">항목</th></tr></thead>
              <tbody>
                <tr><th scope="row">로그인·식별(필수)</th><td>텔레그램 사용자 번호, 텔레그램 표시 이름, 텔레그램 아이디(있는 경우), 언어 설정</td></tr>
                <tr><th scope="row">수강 신청(필수)</th><td>여권 영문 이름, 신청한 반, 수강 상태</td></tr>
                <tr><th scope="row">수강 신청(선택)</th><td>전화번호, 한국어(TOPIK) 수준, 희망 수업</td></tr>
                <tr><th scope="row">교습비 납부(유료반)</th><td>입금 확인 사진(송금 영수증 등)</td></tr>
                <tr><th scope="row">수업 이용</th><td>출석 기록(수업 입장 시각), 서비스 이용 기록</td></tr>
              </tbody>
            </table>
          </div>

          <h2>2. 처리 목적</h2>
          <ul>
            <li>수강생 본인 확인과 로그인</li>
            <li>수강 신청 접수, 교습비 입금 확인, 수업 입장 관리</li>
            <li>출석 관리, 수업 일정·변경 안내, 환불 처리</li>
            <li>학원법에 따른 수강생 관리 장부 작성·보관</li>
          </ul>

          <h2>3. 보유 기간</h2>
          <p>
            수강 종료 후 1년이 지나면 지체 없이 파기합니다. 수강생이 삭제를 요청하면 법령상 보관 의무가 있는 정보를 제외하고 즉시 파기합니다.
            단, 「전자상거래 등에서의 소비자보호에 관한 법률」에 따라 대금 결제·환불 기록은 5년, 소비자 불만·분쟁 처리 기록은 3년 동안 보관합니다.
          </p>

          <h2>4. 제3자 제공</h2>
          <p>학원은 수강생의 개인정보를 제3자에게 제공하지 않습니다. 법령에 따라 수사기관 등이 요구하는 경우에만 예외로 합니다.</p>

          <h2>5. 처리 위탁과 국외 이전</h2>
          <p>학원은 서비스 운영을 위해 아래 업체에 개인정보 처리를 맡기고 있습니다. 데이터는 서울 지역 서버에 저장되지만, 업체가 해외 법인이므로 국외 이전에 해당합니다.</p>
          <div className="s-tablewrap">
            <table className="s-table small">
              <thead><tr><th scope="col">받는 자(국가)</th><th scope="col">맡기는 일</th><th scope="col">항목</th><th scope="col">보유 기간</th></tr></thead>
              <tbody>
                <tr><th scope="row">Supabase Inc.(미국)</th><td>데이터베이스·파일 저장(서울 지역)</td><td>1번 항목 전체</td><td>위탁 계약 종료 또는 3번 기간까지</td></tr>
                <tr><th scope="row">Vercel Inc.(미국)</th><td>홈페이지·수강 관리 서버 운영(서울 지역)</td><td>접속 기록, 처리 중인 정보</td><td>위탁 계약 종료 시까지</td></tr>
                <tr><th scope="row">Zoom Communications, Inc.(미국)</th><td>실시간 화상 수업</td><td>수업 참여 시 입력한 이름, 영상·음성</td><td>Zoom 정책에 따름 (학원은 수업을 녹화하지 않음)</td></tr>
              </tbody>
            </table>
          </div>
          <p className="s-note">이전 방법: 서비스 이용 시 암호화된 네트워크로 전송. 국외 이전을 원하지 않으면 수강 신청을 하지 않거나 삭제를 요청할 수 있으며, 이 경우 수강이 어렵습니다.</p>

          <h2>6. 파기 방법</h2>
          <p>전자 파일은 복구할 수 없는 방법으로 삭제하고, 입금 확인 사진은 저장소에서 영구 삭제합니다.</p>

          <h2>7. 수강생의 권리</h2>
          <p>수강생은 언제든지 자기 개인정보의 열람, 정정, 삭제, 처리 정지를 요청할 수 있습니다. 텔레그램 봇, 이메일, 전화로 요청하면 10일 안에 처리합니다.</p>

          <h2>8. 안전성 확보 조치</h2>
          <ul>
            <li>수강생 정보는 서버에서만 다루며, 브라우저에서는 데이터베이스에 직접 접근할 수 없게 막아 두었습니다.</li>
            <li>입금 확인 사진은 비공개 저장소에 두고, 관리자에게만 10분짜리 임시 링크로 보여 줍니다.</li>
            <li>관리자 화면은 지정된 관리자 계정만 들어갈 수 있으며, 처리 기록을 남깁니다.</li>
          </ul>

          <h2>9. 쿠키</h2>
          <p>로그인 유지를 위해 서명된 로그인 쿠키(30일)만 사용하며, 광고·추적용 쿠키는 쓰지 않습니다.</p>

          <h2>10. 개인정보 보호책임자</h2>
          <dl className="s-info">
            <div><dt>책임자</dt><dd><V v={SITE.privacyOfficer} need="책임자 이름" /></dd></div>
            <div><dt>전화</dt><dd><V v={SITE.phone} need="전화" /></dd></div>
            <div><dt>이메일</dt><dd><V v={SITE.email} need="이메일" /></dd></div>
          </dl>
          <p className="s-note">
            개인정보 침해 신고·상담: 개인정보침해신고센터(privacy.kisa.or.kr, 국번 없이 118), 개인정보분쟁조정위원회(kopico.go.kr, 1833-6972).
          </p>

          <h2>11. 시행일</h2>
          <p>이 방침은 {SITE.policyDate}부터 시행합니다.</p>
        </div>
      </div>
    </>
  );
}
