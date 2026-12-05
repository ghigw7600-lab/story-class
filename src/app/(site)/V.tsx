// 값이 비어 있으면 노란색 '입력 필요'로 보여 줌 (대표가 src/lib/site.ts 를 채우면 사라짐)
export default function V({ v, need }: { v: string | number | null | undefined; need: string }) {
  if (v === "" || v === null || v === undefined) return <mark className="s-need">입력 필요: {need}</mark>;
  return <>{v}</>;
}
