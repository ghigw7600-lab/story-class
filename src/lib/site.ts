// 공개 홈페이지(교육청 원격학원 등록용)에 보이는 학원 정보 — 2026-12-05
// ★ 대표가 채울 곳은 이 파일 하나. 빈 칸("")·null 은 화면에 노란색 '입력 필요'로 보인다.
// 모든 칸을 채우면 ready: true → 검색엔진(구글·네이버)에 노출됨.

export const SITE = {
  ready: false,
  academyName: "스토리코리안 원격학원", // 학원법: 명칭에 '학원'이 들어가야 함 (확정 필요)
  brand: "STORY Korean",
  operator: "STORY CONSULTING", // 운영 회사(유학원)
  regNo: "", // 학원 등록번호 — 등록 전엔 비워 두면 '등록 신청 중'으로 보임
  owner: "", // 설립·운영자(대표자) 이름
  bizNo: "", // 사업자등록번호
  address: "", // 학원(사무실) 주소 — 파주
  phone: "", // 대표 전화
  email: "", // 문의 이메일
  privacyOfficer: "", // 개인정보 보호책임자 이름 (보통 대표자)
  office: "경기도파주교육지원청", // 관할 교육지원청 (주소에 따라 바뀜)
  telegramChannel: "storytopik",
  consultBot: "storyconsulting_bot",
  policyDate: "2026년 12월 5일", // 약관·개인정보처리방침 시행일
};

export const BOT = (process.env.NEXT_PUBLIC_BOT_USERNAME ?? "").trim().replace(/^@/, "") || "storykorean_bot";
export const botLink = (start = "classes") => `https://t.me/${BOT}?start=${start}`;

export type Course = {
  name: string;
  kind: "free" | "paid";
  target: string;
  content: string;
  weeks: number | null; // 교습 기간(주)
  perWeek: number | null; // 주당 수업 횟수
  minutes: number | null; // 1회 수업 시간(분)
  capacity: number; // 정원
  fee: number | null; // 교습비(원), 0 = 무료, null = 미정
};

// 교습과정 — 교육청에 등록한 내용과 똑같이 맞출 것
export const COURSES: Course[] = [
  {
    name: "한국 문화·실전 한국어반",
    kind: "free",
    target: "TOPIK 2급 이상",
    content: "한국 생활 예절·문화, 실제 대화 표현, 유학 생활 한국어",
    weeks: null,
    perWeek: null,
    minutes: null,
    capacity: 12,
    fee: 0,
  },
  {
    name: "TOPIK I 대비반 (1~2급)",
    kind: "paid",
    target: "한글을 읽을 수 있는 초급 학습자",
    content: "TOPIK I 듣기·읽기 유형별 풀이, 기초 어휘·문법",
    weeks: null,
    perWeek: null,
    minutes: null,
    capacity: 12,
    fee: null,
  },
  {
    name: "TOPIK II 대비반 (3~6급)",
    kind: "paid",
    target: "TOPIK 2급 이상",
    content: "TOPIK II 듣기·읽기·쓰기(51~54번) 유형별 풀이와 첨삭",
    weeks: null,
    perWeek: null,
    minutes: null,
    capacity: 12,
    fee: null,
  },
];

export type Teacher = { name: string; subject: string; education: string; license: string; career: string };

// 강사 — 학원법상 강사 정보 게시 필요. 채용되면 채움
export const TEACHERS: Teacher[] = [
  { name: "", subject: "TOPIK I · TOPIK II", education: "", license: "", career: "" },
  { name: "", subject: "한국 문화·실전 한국어", education: "", license: "", career: "" },
];

export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
