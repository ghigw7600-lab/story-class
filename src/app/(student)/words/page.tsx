import { redirect } from "next/navigation";

// 단어장은 복습 탭 안으로 옮김 (2026-12-11). 예전 링크(봇·북마크)는 여기로 와서 넘어감
export default function Words() {
  redirect("/review?tab=words");
}
