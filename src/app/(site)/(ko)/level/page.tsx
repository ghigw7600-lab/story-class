import type { Metadata } from "next";
import LevelTest from "../../views/LevelTest";
import "../../level.css";

export const metadata: Metadata = { title: "내 TOPIK 수준 테스트 (무료 20문제)", description: "문법·어휘 20문제로 내 TOPIK 수준을 5분 만에 확인하세요. 로그인 없이 무료." };

export default function Page() {
  return <section className="s-in lt-wrap"><LevelTest lang="ko" /></section>;
}
