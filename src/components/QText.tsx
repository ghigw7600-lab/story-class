// 문제 글 — [낱말]은 밑줄로 (TOPIK 읽기 3~4번 '밑줄 친 부분' 형식, 2026-12-15)
export default function QText({ text }: { text: string }) {
  const parts = text.split(/\[([^\]]+)\]/);
  return <>{parts.map((p, k) => (k % 2 ? <u key={k} className="q-u">{p}</u> : p))}</>;
}
