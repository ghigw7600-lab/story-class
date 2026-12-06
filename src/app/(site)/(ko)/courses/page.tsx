import type { Metadata } from "next";
import Courses from "../../views/Courses";

export const metadata: Metadata = { title: "교습과정·교습비·환불 기준" };

export default function Page() {
  return <Courses lang="ko" />;
}
