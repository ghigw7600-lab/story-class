import type { Metadata } from "next";
import Teachers from "../../views/Teachers";

export const metadata: Metadata = { title: "O‘qituvchilar" };

export default function Page() {
  return <Teachers lang="uz" />;
}
