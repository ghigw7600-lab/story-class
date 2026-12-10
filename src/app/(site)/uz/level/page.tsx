import type { Metadata } from "next";
import LevelTest from "../../views/LevelTest";
import "../../level.css";

export const metadata: Metadata = { title: "TOPIK darajangizni bilib oling (bepul test)", description: "20 ta savol bilan TOPIK darajangizni 5 daqiqada bilib oling. Bepul, ro‘yxatdan o‘tmasdan." };

export default function Page() {
  return <section className="s-in lt-wrap"><LevelTest lang="uz" /></section>;
}
