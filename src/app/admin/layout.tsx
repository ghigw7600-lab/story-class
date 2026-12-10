import AdminNav from "./AdminNav";
import "./admin.css";

// 원장 관리 화면 틀 (2026-12-11 새로): PC = 왼쪽 메뉴 / 휴대폰 = 위쪽 줄 + [메뉴]로 펼침
// 색·글자·간격은 학생 화면·홈페이지와 같은 토큰. 각 화면의 .card·.btn·.input 등은 admin.css에서 새 모양으로.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="adm" lang="ko">
      <a className="skip" href="#main">본문 바로가기</a>
      <AdminNav />
      <main id="main" className="adm-main">{children}</main>
    </div>
  );
}
