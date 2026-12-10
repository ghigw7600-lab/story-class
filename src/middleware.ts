import { NextResponse, type NextRequest } from "next/server";

// 텔레그램으로 로그인한 적 있는 학생이 홈('/', '/uz')에 오면 강의실로 (2026-12-10)
// 홈을 일부러 보려면 ?home=1. 원장은 표시 쿠키가 없어 그대로 홈.
export function middleware(req: NextRequest) {
  if (req.cookies.get("st_in")?.value !== "1") return;
  if (req.nextUrl.searchParams.has("home")) return;
  return NextResponse.redirect(new URL("/class", req.url));
}

export const config = { matcher: ["/", "/uz"] };
