import Home from "../views/Home";

export const revalidate = 3600; // 시험 일정·채널 글을 한 시간마다 새로 읽음

export default function Page() {
  return <Home lang="uz" />;
}
