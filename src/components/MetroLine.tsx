import "./metro.css";

// 12주 노선도 — Story TOPIK의 대표 장치(2026-12-11, 대표 "위트 한 스푼").
// 2급역에서 출발해 매주 한 역씩, 12번째 역이 3급. 공개 홈·강의실 진도에서 같은 모양으로 씀.
export default function MetroLine({ at = 0, from, to, label, here, className }: {
  at?: number; // 지금 있는 역 (0 = 출발 전, 1~12 = 주차)
  from: string; to: string; label: string; here: string; className?: string;
}) {
  const stops = Array.from({ length: 13 }, (_, i) => i); // 0 = 출발역(2급), 12 = 종점(3급)
  return (
    <figure className={`metro${className ? ` ${className}` : ""}`} aria-label={label}>
      <ol>
        {stops.map((i) => (
          <li key={i} className={`${i < at ? "done" : ""}${i === at ? " here" : ""}${i === 12 ? " end" : ""}`}>
            <span className="dot" aria-hidden="true" />
            {i === at && <span className={`here-tag${i === 0 ? " l" : i === 12 ? " r" : ""}`}>{here}</span>}
          </li>
        ))}
      </ol>
      <figcaption>
        <b>{from}</b>
        <span>{label}</span>
        <b className="to">{to}</b>
      </figcaption>
    </figure>
  );
}
