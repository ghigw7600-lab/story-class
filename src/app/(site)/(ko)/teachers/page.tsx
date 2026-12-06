import type { Metadata } from "next";
import Teachers from "../../views/Teachers";

export const metadata: Metadata = { title: "강사 소개" };

export default function Page() {
  return <Teachers lang="ko" />;
}
