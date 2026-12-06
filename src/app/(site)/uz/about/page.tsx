import type { Metadata } from "next";
import About from "../../views/About";

export const metadata: Metadata = { title: "Biz haqimizda" };

export default function Page() {
  return <About lang="uz" />;
}
