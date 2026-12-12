// 공개 홈페이지(교육청 원격학원 등록용, 한국어 + 우즈벡어)에 보이는 학원 정보 — 2026-12-05
// ★ 대표가 채울 곳은 이 파일 하나. 빈 칸("")·null 은 화면에 노란색 '입력 필요'로 보인다.
// 모든 칸을 채우면 ready: true → 검색엔진(구글·네이버)에 노출됨.

export const SITE = {
  ready: false,
  academyName: "STORY TOPIK", // 학원 명칭 (2026-12-12 대표 확정)
  academyNameUz: "STORY TOPIK", // 우즈벡어 화면용 학원 이름 (2026-12-12 대표 확정)
  brand: "Story TOPIK", // 2026-12-10 STORY Korean → Story TOPIK
  bizName: "스토리", // 사업자 상호 (유학원 사업자에 학원업 업종 추가)
  bizBrand: "STORY CONSULTING",
  owner: "최유진", // 대표자 = 학원 설립·운영자
  bizNo: "232-01-43199", // 2026-12-12 대표 확인
  regNo: "", // 학원 등록번호 — 등록 전엔 비워 두면 '등록 신청 중'으로 보임
  address: "경기도 파주시 야당동 1052, 510호", // 학원(사무실) 주소 — 동료 사이트 표기 기준, 대표 확인 필요
  phone: "+82-10-2865-7600", // 대표 전화 (2026-12-12 대표 휴대폰)
  email: "storytopik@gmail.com", // 문의 이메일
  privacyOfficer: "기광우", // 개인정보 보호책임자 (2026-12-12 대표)
  office: "경기도파주교육지원청", // 관할 교육지원청 (주소에 따라 바뀜)
  telegramChannel: "storytopik",
  policyDate: "2026년 12월 5일", // 약관·개인정보처리방침 시행일
};

/** 제목 등 글자로만 쓰는 곳 — 학원 이름이 정해지기 전엔 브랜드 이름 */
export const academyTitle = (lang: Lang = "ko") =>
  (lang === "uz" ? SITE.academyNameUz : SITE.academyName) || SITE.brand;

export type Lang = "ko" | "uz";

export const BOT = (process.env.NEXT_PUBLIC_BOT_USERNAME ?? "").trim().replace(/^@/, "") || "storykorean_bot";
export const botLink = (start = "classes") => `https://t.me/${BOT}?start=${start}`;
export const channelLink = () => `https://t.me/${SITE.telegramChannel}`;

export type Course = {
  name: { ko: string; uz: string };
  target: { ko: string; uz: string };
  content: { ko: string; uz: string };
  weeks: number | null; // 교습 기간(주)
  perWeek: number | null; // 주당 수업 횟수
  minutes: number | null; // 1회 수업 시간(분)
  capacity: number | null; // 정원
  fee: number | null; // 교습비(원), null = 미정
};

// 교습과정 — 2026-12-10 대표: AI 판서 강의(매일 19:00 KST 업로드) · 가격 동결 Standard 99,000 / Premium 180,000(월)
// 교육청에 등록한 내용과 똑같이 맞출 것 (등록 전 대표 확인 필요)
export const COURSES: Course[] = [
  {
    name: { ko: "TOPIK II 3급 완성 · Standard", uz: "TOPIK II 3-daraja · Standard" },
    target: { ko: "국내 어학당 2급 이상 학생", uz: "Koreyadagi til markazlarida 2-darajadan yuqori o‘quvchilar" },
    content: {
      ko: "매일 AI 판서 강의(약 15분) + 문제 10개 + 단어 5개, 토요일 주간 평가, 주 1회 한국인 강사 문제풀이",
      uz: "Har kuni AI doska darsi (taxm. 15 daqiqa) + 10 ta savol + 5 ta so‘z, shanba kuni haftalik test, haftada 1 marta koreys o‘qituvchi bilan savollar tahlili",
    },
    weeks: 4,
    perWeek: 6,
    minutes: 30,
    capacity: 15, // 정원 기본 15명 (2026-12-11 대표)
    fee: 99000,
  },
  {
    name: { ko: "TOPIK II 3급 완성 · Premium", uz: "TOPIK II 3-daraja · Premium" },
    target: { ko: "국내 어학당 2급 이상 학생", uz: "Koreyadagi til markazlarida 2-darajadan yuqori o‘quvchilar" },
    content: {
      ko: "Standard 전부 + 쓰기(51~54번) 매주 1:1 첨삭 + 개인 학습 계획",
      uz: "Standard tarifdagi hamma narsa + yozish (51–54) har hafta 1:1 tekshiruv + shaxsiy o‘quv reja",
    },
    weeks: 4,
    perWeek: 6,
    minutes: 30,
    capacity: 15, // 정원 기본 15명 (2026-12-11 대표)
    fee: 180000,
  },
];

export type Teacher = { name: string; subject: { ko: string; uz: string }; education: string; license: string; career: string; photo?: string };

// 강사 — 학원법상 강사 정보 게시 필요. 2026-12-12: 원장(최유진) 사진 = 동료 사이트 storytopik.com에서 가져옴(대표 지시) — 원장 실제 사진을 바탕으로 복장·배경만 AI로 만든 사진(대표 확인). 신설 학원이라 학력·경력 칸은 비워 둠 → 화면에서 그 줄을 숨김
export const TEACHERS: Teacher[] = [
  {
    name: "최유진 원장",
    subject: { ko: "TOPIK II 3급 완성 · 모든 강의 검수", uz: "TOPIK II 3-daraja · barcha darslarni tekshiradi" },
    education: "",
    license: "교육부 정교사 자격",
    career: "",
    photo: "/brand/director.jpg",
  },
];

export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
export const wonUz = (n: number) => `${n.toLocaleString("ru-RU")} von`;
