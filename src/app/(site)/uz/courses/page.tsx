import type { Metadata } from "next";
import Courses from "../../views/Courses";

export const metadata: Metadata = { title: "Dastur, narx va pulni qaytarish" };

export default function Page() {
  return <Courses lang="uz" />;
}
