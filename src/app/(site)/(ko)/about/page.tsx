import type { Metadata } from "next";
import About from "../../views/About";

export const metadata: Metadata = { title: "학원 소개" };

export default function Page() {
  return <About lang="ko" />;
}
