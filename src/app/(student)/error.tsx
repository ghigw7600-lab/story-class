"use client";
// 학생 화면에서 예기치 못한 오류가 나도 'Application error' 대신 다시 시도 안내 (2026-12-12)
export default function StudentError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap" style={{ paddingTop: 48, textAlign: "center" }}>
      <p><b>Xatolik yuz berdi · Произошла ошибка</b></p>
      <p className="muted">Internetni tekshirib, qaytadan urinib koʻring. Rasm katta boʻlsa, skrinshot yuklang.</p>
      <p style={{ marginTop: 16, display: "flex", gap: 8, justifyContent: "center" }}>
        <button className="btn primary" onClick={() => reset()}>Qayta urinish</button>
        <a className="btn" href="/home">Bosh sahifa</a>
      </p>
    </div>
  );
}
