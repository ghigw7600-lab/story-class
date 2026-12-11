import json, os
D = os.path.dirname(os.path.abspath(__file__))
def B(label, v="secondary", to=None):
    e = {"type": "button", "label": label, "variant": v}
    if to: e["to"] = to
    return e
def T(t): return {"type": "title", "text": t}
def X(t, n=1): return {"type": "text", "text": t, "lines": n}
def SEC(t): return {"type": "section", "title": t}
def L(items, to=None):
    e = {"type": "list", "items": items}
    if to: e["to"] = to
    return e
def C(items, to=None):
    e = {"type": "cards", "items": items}
    if to: e["to"] = to
    return e
def F(*fields): return {"type": "form", "fields": [f if isinstance(f, dict) else {"label": f} for f in fields]}
def TAB(items, a=0): return {"type": "tabs", "items": items, "active": a}
def TB(cols, rows=5, to=None):
    e = {"type": "table", "columns": cols, "rows": rows}
    if to: e["to"] = to
    return e
def FIL(items): return {"type": "filters", "items": items}
def ST(items): return {"type": "stats", "items": items}
def S(id, title, purpose, els, cur=None, note=None, end=False):
    s = {"id": id, "title": title, "purpose": purpose, "elements": els}
    if cur: s["nav_current"] = cur
    if note: s["note"] = note
    if end: s["end"] = True
    return s
def dump(name, spec):
    json.dump(spec, open(os.path.join(D, name), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

RULES = {"forbidden_terms": {"공식 시험": "실전형 모의고사", "3분 테스트": "20문항 · 약 6분", "Darslar": "강의실"},
         "notes": ["관리자 입구는 학생 화면에 두지 않는다 (동료 사이트 문제)",
                   "결제 3단계는 로그인 전에 보여 준다 (동료 사이트 이탈 지점)",
                   "학생 화면 글자 14px 이상, 누르는 곳 44px 이상",
                   "한 화면 한 언어 (우즈벡어 화면에 한국어 버튼 섞지 않기, 수업 본문 한국어는 예외)"]}

# ───────────── 학생·방문자 (모바일) AS-IS
pub_nav = {"type": "nav", "items": [{"label": "홈", "to": "home"}, {"label": "수업", "to": "courses"}, {"label": "강사", "to": "teachers"}, {"label": "소개", "to": "about"}, {"label": "수준 테스트", "to": "level"}]}
st_nav_asis = {"type": "nav", "items": [{"label": "강의실", "to": "class"}, {"label": "시험", "to": "test"}, {"label": "오답", "to": "review"}, {"label": "단어", "to": "words"}, {"label": "마이", "to": "my"}]}
asis_st = {
 "title": "Story TOPIK 학생 화면 — 현재(as-is)", "device": "mobile", "start": "home", "plan_rules": RULES,
 "flows": [
  {"id": "01", "title": "방문자 → 신청", "desc": "공개 홈에서 가격 버튼을 누르면 로그인 → /home(신청 폼)으로 간다. 결제 단계는 로그인 뒤에야 보인다.", "screens": [
   S("home", "공개 홈 (/uz)", "Story TOPIK 소개와 가격", [pub_nav, T("Story TOPIK"), X("AI 판서 강의 · 매일 19시", 2), B("텔레그램으로 시작", "primary", "login"), B("수준 테스트", "secondary", "level"), SEC("수업 방식"), C(["매일 수업", "문제 10", "단어 5"]), SEC("가격"), C(["Standard 99,000", "Premium 180,000"], "login"), SEC("자주 묻는 질문"), L(["Q1", "Q2", "Q3", "Q4"])], "홈"),
   S("courses", "수업 안내", "커리큘럼 설명", [pub_nav, T("수업"), X("12주 과정 설명", 4), C(["1~4주", "5~8주", "9~12주"]), B("신청", "primary", "login")], "수업"),
   S("teachers", "강사", "원장 소개", [pub_nav, T("강사"), {"type": "image"}, X("원장 소개 (실사진 아직 없음)", 3)], "강사"),
   S("about", "소개", "학원 소개", [pub_nav, T("소개"), X("소개 글", 5)], "소개"),
   S("level", "수준 테스트", "20문항 자가 진단", [pub_nav, T("수준 테스트"), X("문항 1/20", 1), F({"label": "보기 4개", "kind": "radio"}), B("다음", "primary"), B("결과 → 봇으로", "secondary", "login")], "수준 테스트"),
   S("login", "로그인", "텔레그램 로그인", [T("로그인"), X("텔레그램 로그인 위젯", 1), B("Telegram으로 로그인", "primary", "apply")]),
   S("apply", "신청 (/home)", "반 고르고 이름·연락처·영수증", [T("수강 신청"), C(["3급도전반"]), F("영문 이름", "전화", "결제 방법", "영수증 사진", "메모"), B("신청하기", "primary"), B("대기 등록", "secondary"), B("다시 제출", "secondary"), B("취소", "text")], note="버튼 4개·폼 5칸이 상태 구분 없이 한 화면에"),
  ]},
  {"id": "02", "title": "수강생 매일", "desc": "st_in 쿠키 있으면 홈 대신 강의실로 바로 온다.", "screens": [
   S("class", "강의실", "오늘 수업, 이어보기, 전체 목록", [st_nav_asis, T("강의실"), C(["오늘 수업 ▶"], "lesson"), SEC("최근"), L(["수업 A", "수업 B", "수업 C"], "lesson"), SEC("요약"), ST(["완료", "진행", "평균점"]), SEC("전체"), FIL(["전체", "문법", "어휘", "읽기", "듣기"]), L(["…"], "lesson"), B("홈페이지", "text", "home")], "강의실"),
   S("lesson", "수업 보기", "판서 강의 + 문제 + 단어", [B("← 수업 관리(원장만)", "text"), T("-아서/어서 vs -(으)니까"), {"type": "image"}, SEC("단어"), L(["단어 5"]), SEC("문제"), L(["문제 10"]), B("다음 수업", "secondary", "class")]),
   S("test", "시험", "토요 시험 (아직 빈 화면)", [st_nav_asis, T("시험"), X("아직 시험 없음", 2), B("강의실로", "secondary", "class")], "시험"),
   S("review", "오답노트", "틀린 문제 다시", [st_nav_asis, T("오답노트"), L(["틀린 문제…"], "lesson")], "오답"),
   S("words", "단어장", "배운 단어", [st_nav_asis, T("단어"), L(["단어…"])], "단어"),
   S("my", "마이페이지", "수강 정보, 언어", [st_nav_asis, T("마이"), ST(["반", "남은 일수"]), L(["오늘 수업", "질문하기", "자료실", "봇"]), B("홈페이지", "text", "home"), F({"label": "언어 uz/ko", "kind": "radio"}), B("변경", "secondary"), B("로그아웃", "text")], "마이"),
  ]}]}
dump("asis-student.json", asis_st)

# ───────────── 학생·방문자 (모바일) TO-BE
pub = {"type": "nav", "items": [{"label": "수업 방식", "to": "t_home"}, {"label": "가격", "to": "t_price"}, {"label": "수준 테스트", "to": "t_level"}, {"label": "로그인", "to": "t_login"}]}
stn = {"type": "nav", "items": [{"label": "강의실", "to": "t_class"}, {"label": "시험", "to": "t_test"}, {"label": "복습", "to": "t_review"}, {"label": "내 정보", "to": "t_my"}]}
tobe_st = {
 "title": "Story TOPIK 학생 화면 — 개편안(to-be)", "device": "mobile", "start": "t_home", "plan_rules": RULES,
 "flows": [
  {"id": "01", "title": "방문자: 알아보기 → 체험 → 수준 테스트", "desc": "공개 메뉴 4개(수업 방식·가격·수준 테스트·로그인). 강사·소개·수업 안내는 홈 섹션으로 합친다. 체험 수업은 로그인 없이 바로 본다.", "screens": [
   S("t_home", "홈", "‘매일 19시 15분 수업으로 3급’ 약속과 체험 수업 한 번 보기", [pub, T("매일 19시, 15분 강의로 TOPIK 3급"), X("어학당 2급 → TOPIK II 3급 · 12주", 1), B("무료 체험 수업 보기", "primary", "t_sample"), B("내 수준 알아보기 (20문항 · 약 6분)", "text", "t_level"), SEC("하루 수업은 이렇게"), L(["① 판서 강의 15분", "② 문제 10개", "③ 단어 5개"]), SEC("가르치는 사람"), X("원장 실사진 + 자격 한 줄 (사진 받으면)", 2), SEC("자주 묻는 질문"), L(["언제 시작?", "놓친 수업은?", "환불은?"])], "수업 방식", note="히어로는 글 1줄+버튼 1개. 시계·배경영상 없음. 강사 6명 선택 같은 기능은 넣지 않음."),
   S("t_sample", "체험 수업", "실제 수업 한 편을 로그인 없이 끝까지", [T("체험: -아서/어서 vs -(으)니까"), {"type": "image"}, X("플레이어: 재생·10초 뒤로·속도·자막(우즈벡어)", 1), SEC("문제 3개 맛보기"), L(["문제 1", "문제 2", "문제 3"]), B("이 수업이 매일 옵니다 → 가격 보기", "primary", "t_price")], note="플레이어 버튼도 우즈벡어로 통일"),
   S("t_level", "수준 테스트", "20문항 · 약 6분, 정직한 이름", [pub, T("내 TOPIK 수준"), X("20문항 · 약 6분 · 결과는 바로", 1), X("진행 3/20", 1), F({"label": "보기 4개 (큰 버튼)", "kind": "radio"}), B("다음", "primary", "t_result")], "수준 테스트"),
   S("t_result", "테스트 결과", "내 수준과 맞는 반 추천", [T("예상 수준: 2급"), X("3급도전반이 맞아요 — 12/14 시작", 2), B("이 반 신청하기", "primary", "t_price"), B("결과를 텔레그램으로 받기", "text")]),
  ]},
  {"id": "02", "title": "방문자: 가격 → 신청 3단계", "desc": "결제 방법·영수증·승인 3단계를 로그인 전에 보여 준다. 로그인은 영수증 낼 때 한 번.", "screens": [
   S("t_price", "가격·신청", "반, 가격, 신청 3단계를 한 화면에", [pub, T("3급도전반 · 12/14 시작"), C(["Standard 99,000원 — 매일 수업·문제·단어·토요 시험", "Premium 180,000원 — + 쓰기 첨삭·1:1 질문"]), SEC("신청은 3단계"), L(["① 입금 (국내 이체 · 우즈벡 카드)", "② 영수증 사진 올리기", "③ 원장 확인 → 강의실 열림 (보통 하루 안)"]), B("Standard로 신청", "primary", "t_login"), B("환불 규정", "text")], "가격"),
   S("t_login", "텔레그램으로 계속", "영수증을 낼 사람 확인", [T("텔레그램으로 계속하기"), X("이름·연락처를 따로 적지 않아도 됩니다", 1), B("Telegram으로 로그인", "primary", "t_pay")], "로그인"),
   S("t_pay", "② 입금·영수증", "입금 정보 보고 영수증 1장 올리기", [X("1 입금 ─ 2 영수증 ─ 3 확인", 1), T("99,000원 입금"), L(["국내 계좌 ○○은행 ○○○-○○", "우즈벡 카드 ○○○○"]), F("영수증 사진", "영문 이름 (여권과 같게)"), B("영수증 보내기", "primary", "t_wait")]),
   S("t_wait", "③ 확인 기다리는 중", "지금 상태와 다음 일을 안심시키기", [X("1 입금 ✓ ─ 2 영수증 ✓ ─ 3 확인 중", 1), T("원장이 확인하고 있어요"), X("보통 하루 안. 열리면 텔레그램으로 알려 드려요.", 2), B("체험 수업 다시 보기", "secondary", "t_sample"), B("영수증 다시 내기", "text", "t_pay")], end=True, note="거절되면 같은 화면이 '다시 내 주세요 + 이유'로 바뀜"),
  ]},
  {"id": "03", "title": "수강생: 매일 수업", "desc": "봇 아래 [📘 강의실] 버튼 → 바로 여기. 메뉴 4개(강의실·시험·복습·내 정보), 모바일은 아래 탭, PC는 위쪽 한 줄.", "screens": [
   S("t_class", "강의실", "오늘 할 수업 하나를 바로 시작", [stn, X("3급도전반 · 12주 중 2주차", 1), T("오늘 수업"), C(["-아서/어서 vs -(으)니까 · 15분 · 이어보기 6:20"], "t_lesson"), B("이어서 보기", "primary", "t_lesson"), SEC("이번 주"), X("월 ✓ 화 ✓ 수 ▶ 목 · 금 · 토 시험", 1), SEC("놓친 수업 2개"), L(["12/15 듣기", "12/16 어휘"], "t_lesson"), B("지난 수업 모두", "text", "t_all")], "강의실", note="19시 전에는 '오늘 19:00 공개' 카운트다운 + 어제 수업 복습이 주 행동"),
   S("t_lesson", "수업", "강의 → 문제 → 단어를 한 흐름으로", [X("① 강의 ─ ② 문제 ─ ③ 단어", 1), T("-아서/어서 vs -(으)니까"), {"type": "image"}, X("재생·10초 뒤로·속도·자막", 1), B("문제 풀기", "primary", "t_quiz")]),
   S("t_quiz", "문제 10", "한 문제씩, 바로 정답 확인", [X("② 문제 4/10", 1), T("빈칸에 맞는 것은?"), F({"label": "보기 4개", "kind": "radio"}), X("정답·해설 (우즈벡어)", 2), B("다음 문제", "primary"), B("단어로", "text", "t_words")]),
   S("t_words", "단어 5 · 완료", "단어 확인하고 오늘 끝", [X("③ 단어", 1), L(["단어 1 — 뜻", "단어 2", "단어 3", "단어 4", "단어 5"]), T("오늘 수업 끝! 8/10"), B("강의실로", "primary", "t_class"), B("틀린 2문제 다시", "text", "t_review")], end=True),
   S("t_all", "지난 수업", "주차별로 다시 보기", [stn, T("지난 수업"), FIL(["주차"]), L(["2주차 · 5개 중 4 완료", "1주차 · 6/6"], "t_lesson")], "강의실"),
  ]},
  {"id": "04", "title": "수강생: 시험·복습·내 정보", "screens": [
   S("t_test", "시험", "토요 주간 시험과 실전형 모의고사", [stn, T("시험"), C(["12/19(토) 1주차 시험 — 문제 20 · 30분"]), B("시험 보기", "primary"), SEC("지난 결과"), L(["아직 없음 — 첫 시험은 12/19"])], "시험", note="'공식' 표현 금지 → '실전형 모의고사'"),
   S("t_review", "복습", "틀린 문제와 단어를 다시", [stn, T("복습"), TAB(["틀린 문제 6", "단어 25"]), L(["12/15 문제 3 — 다시 풀기", "12/16 문제 7"]), B("6문제 모두 다시 풀기", "primary", "t_quiz")], "복습"),
   S("t_my", "내 정보", "수강 상태·결제·언어·질문", [stn, T("김○○"), X("3급도전반 · 1/10까지 (26일 남음)", 1), L(["결제 내역", "언어: O'zbekcha / 한국어", "원장에게 질문 (텔레그램)", "환불 규정"]), B("로그아웃", "text")], "내 정보", note="관리자 입구 없음. 원장은 /admin으로 직접"),
  ]}]}
dump("tobe-student.json", tobe_st)

# ───────────── 원장 관리 (PC) AS-IS
an = {"type": "nav", "items": [{"label": "오늘 할 일", "to": "a_today"}, {"label": "매일 수업", "to": "a_lessons"}, {"label": "반·입금", "to": "a_classes"}, {"label": "기출", "to": "a_past"}, {"label": "관심 학생", "to": "a_leads"}, {"label": "공지", "to": "a_announce"}, {"label": "채널 메뉴", "to": "a_menu"}, {"label": "자동 글", "to": "a_auto"}, {"label": "퀴즈", "to": "a_channel"}, {"label": "카드", "to": "a_cards"}, {"label": "소식", "to": "a_news"}, {"label": "시험 일정", "to": "a_exams"}, {"label": "자료실", "to": "a_library"}, {"label": "설정", "to": "a_settings"}]}
asis_ad = {
 "title": "Story TOPIK 관리 — 현재(as-is)", "device": "desktop", "start": "a_today", "nav": an, "plan_rules": RULES,
 "flows": [
  {"id": "01", "title": "매일 하는 일", "desc": "미니앱 화면을 사이드바에 옮긴 상태. 메뉴 14개.", "screens": [
   S("a_today", "오늘 할 일", "대기 건 확인", [T("오늘 할 일"), ST(["입금 대기", "승인할 수업", "새 관심 학생", "손볼 반"]), SEC("입금·승인 확인 대기"), L(["김○○ 영수증", "이○○"]), F("메모"), B("✔ 승인", "primary"), B("✔ 입금 확인", "primary"), B("거절·안내", "secondary", "a_reject"), SEC("손볼 반"), L(["3급도전반"], "a_class"), B("반 전체 보기 · 새 반", "text", "a_classes")], "오늘 할 일", note="filled 버튼 2개가 행마다 반복"),
   S("a_lessons", "매일 수업 검수", "주간 수업 승인", [T("📘 매일 수업 — 원장 검수"), B("지금 올리기", "primary"), SEC("이번 주·다음 주"), L(["12/14 초안", "12/15 승인"]), B("👀 미리보기", "secondary"), B("건너뛰기", "secondary"), B("승인 취소", "secondary"), B("✔ 승인", "primary"), SEC("수업 올리기"), F("JSON 파일", "날짜", "종류"), B("올리기", "secondary"), SEC("학생 질문 받는 곳"), F("@아이디"), B("저장", "secondary"), SEC("반 비공개 그룹방"), F("그룹 ID", "초대 링크"), B("저장", "secondary")], "매일 수업", note="검수·업로드·설정 3가지 일이 한 화면"),
   S("a_reject", "거절·안내", "입금 거절 사유", [T("거절·안내"), F("이유", "안내 문구", "다시 받기", "메모"), B("보내기", "primary")]),
  ]},
  {"id": "02", "title": "반·학생", "screens": [
   S("a_classes", "반 목록", "반 보기", [T("📚 반"), B("+ 새 반", "primary", "a_newclass"), B("🙋 관심 학생 보기", "secondary", "a_leads"), C(["3급도전반", "…"], "a_class")], "반·입금"),
   S("a_newclass", "새 반", "반 만들기", [T("새 반"), F("이름", "트랙", "요금", "요일", "시간", "시작", "끝", "신청 마감"), B("만들기", "primary")]),
   S("a_class", "반 상세", "학생·입금·출석", [T("3급도전반"), B("← 반 목록", "text", "a_classes"), B("상태 바꾸기", "secondary", "a_status"), TAB(["학생", "입금", "일정", "기록"]), FIL(["전체", "대기", "확인", "그만둠"]), TB(["학생", "상태", "입금", "출석률", "점수", "언제", "무엇"], 6), B("✔ 승인", "primary"), B("입금 확인", "primary"), B("거절·안내", "secondary", "a_reject"), F("이유"), B("그만둠", "secondary")], "반·입금"),
   S("a_status", "반 상태", "모집/진행/종료", [T("반 상태"), F("상태", "신청 마감", "메모", "알림"), B("저장", "primary")]),
   S("a_leads", "관심 학생", "봇 문의자 관리", [T("🙋 관심 학생"), FIL(["단계", "레벨", "언어"]), L(["김○○ — 2급", "…"]), F("메모"), B("저장", "secondary"), B("반에 넣기", "primary")], "관심 학생"),
   S("a_announce", "공지", "학생에게 보내기", [T("공지"), FIL(["반", "대상", "언어", "방법"]), F("제목", "본문", "버튼", "링크", "예약"), B("미리보기", "secondary"), B("보내기", "primary")], "공지"),
   S("a_past", "기출", "기출 자료 업로드", [T("기출"), F("파일"), B("올리기", "primary"), B("삭제", "secondary")], "기출"),
  ]},
  {"id": "03", "title": "채널 운영 (6개 메뉴로 흩어짐)", "screens": [
   S("a_menu", "채널 메뉴", "고정 메뉴 글", [T("채널 메뉴"), X("미리보기", 3), B("📌 채널에 올리고 고정하기", "primary")], "채널 메뉴"),
   S("a_auto", "자동 글", "자동 운영 일정", [T("⚙️ 자동 운영"), B("켜기/끄기", "primary"), SEC("창고"), TB(["종류", "남은 개수", "약"], 4), SEC("한 주 일정"), TB(["요일", "시간", "종류", "…"], 7), SEC("지금 바로 올리기"), B("📥 자료 소개", "secondary"), B("📢 수업 모집", "secondary"), B("🎓 유학 상담", "secondary"), SEC("다음 재미 콘텐츠"), B("버리기", "secondary"), B("저장", "secondary"), B("지금 올리기", "secondary")], "자동 글", note="폼 칸 21개"),
   S("a_channel", "퀴즈", "퀴즈 창고", [T("퀴즈"), F("문제", "보기1", "보기2", "보기3", "보기4", "정답"), B("추가", "primary"), TB(["문제", "정답", "상태", "올린 때", "…"], 5)], "퀴즈"),
   S("a_cards", "아침 카드", "표현·투표 카드", [T("🌅 아침 카드"), F("요청"), B("✨ Claude로 초안 만들기", "primary"), SEC("오늘의 표현"), B("✔ 모두 승인", "primary"), SEC("참여 투표"), B("✔ 모두 승인", "primary"), SEC("직접 추가"), F("표현", "뜻", "예문"), B("창고에 넣기", "secondary"), SEC("최근 올린 카드"), TB(["종류", "내용", "올린 때", "…"], 5)], "카드", note="버튼 12개·입력 24개"),
   S("a_news", "소식", "뉴스 글", [T("소식"), F("제목", "본문", "링크"), B("초안", "secondary"), B("승인", "primary"), B("지금 올리기", "secondary"), TB(["제목", "상태", "때"], 5)], "소식"),
   S("a_exams", "시험 일정", "TOPIK 회차", [T("시험 일정"), F("회차", "시험일", "접수 시작", "접수 끝", "발표", "…"), B("저장", "primary"), TB(["회차", "시험일", "접수", "발표", "…"], 5)], "시험 일정"),
   S("a_library", "자료실", "PDF 자료", [T("자료실"), FIL(["종류", "레벨"]), F("파일", "제목", "설명"), B("올리기", "primary"), L(["자료…"])], "자료실"),
   S("a_settings", "설정", "링크 모음", [T("설정"), L(["채널 메뉴", "연락처", "…"])], "설정"),
  ]}]}
dump("asis-admin.json", asis_ad)

# ───────────── 원장 관리 (PC) TO-BE
tn = {"type": "nav", "items": [{"label": "오늘", "to": "b_today"}, {"label": "수업", "to": "b_cal"}, {"label": "학생", "to": "b_students"}, {"label": "반", "to": "b_classes"}, {"label": "채널", "to": "b_channel"}, {"label": "설정", "to": "b_settings"}]}
tobe_ad = {
 "title": "Story TOPIK 관리 — 개편안(to-be)", "device": "desktop", "start": "b_today", "nav": tn, "plan_rules": RULES,
 "flows": [
  {"id": "01", "title": "원장의 하루: 처리할 일 한 줄로", "desc": "메뉴 14개 → 6개. ‘오늘’은 처리할 일 큐 하나. 각 줄을 누르면 그 일 화면으로 가고, 끝나면 다음 줄로 돌아온다.", "screens": [
   S("b_today", "오늘", "지금 처리할 일을 위에서부터 하나씩", [T("12월 14일 (월) · 오늘 19:00 수업 공개 예정"), ST(["입금 확인 2", "검수할 수업 3", "새 관심 학생 4"]), SEC("처리할 일"), L(["입금 확인 — 김○○ · 3급도전반 · 99,000원", "수업 검수 — 12/15 듣기 (내일 19시)", "관심 학생 — 이○○ · 수준 2급"], "b_pay"), B("첫 일부터 처리", "primary", "b_pay"), SEC("오늘 수업"), X("12/14 -아서/어서 · 승인됨 · 19:00 자동 공개 → 채널·봇·반 그룹", 1)], "오늘", note="KPI 숫자 3개는 큐 필터 역할. 할 일 0이면 '다 끝났어요' 빈 상태"),
  ]},
  {"id": "02", "title": "수업: 만들기 → 검수 → 공개", "desc": "AI 수업 제작 흐름 그대로: 주제 → 초안 생성 → 원장 검수 → 승인 → 19시 자동 공개.", "screens": [
   S("b_cal", "수업 일정", "2주치 수업 상태를 달력으로", [T("수업 일정"), TAB(["이번 주", "다음 주"]), TB(["날짜", "종류", "주제", "상태"], 12, "b_review"), B("다음 주 수업 만들기", "primary", "b_make")], "수업", note="상태는 글자 배지: 초안 / 검수 완료 / 공개됨 / 건너뜀"),
   S("b_make", "수업 만들기", "주제 5개 넣으면 초안 생성", [T("다음 주 수업 만들기 (12/21~12/26)"), F("월 주제", "화 주제", "수 주제", "목 주제", "금 주제"), B("초안 만들기", "primary", "b_cal"), X("또는 수업 파일(JSON) 올리기", 1)], "수업"),
   S("b_review", "수업 검수", "학생이 볼 화면 그대로 보며 고치고 승인", [T("12/15 (화) 듣기 · 초안"), TAB(["강의", "문제 10", "단어 5"]), {"type": "image"}, X("학생 화면 미리보기 (플레이어 그대로)", 1), F("판서 문장 고치기", "해설(우즈벡어)"), B("승인 — 12/15 19:00 공개", "primary", "b_cal"), B("건너뛰기", "text")], "수업", note="화면 위에 '이전·다음 날' 이동으로 연속 검수"),
  ]},
  {"id": "03", "title": "학생·반", "desc": "입금·승인·관심 학생을 ‘학생’ 하나로. 학생 한 명의 모든 정보는 학생 상세 한 곳에.", "screens": [
   S("b_students", "학생", "모든 학생을 상태별로", [T("학생"), TAB(["입금 확인 2", "수강 중 18", "관심 4", "끝남"]), {"type": "search", "placeholder": "이름 검색"}, FIL(["반"]), TB(["이름", "반", "상태", "출석률", "평균 점수", "마지막 접속"], 8, "b_student")], "학생"),
   S("b_pay", "입금 확인", "영수증 보고 확인 한 번", [T("김○○ · 3급도전반 · Standard"), {"type": "image"}, X("영수증 · 99,000원 · 12/13 22:10", 1), B("입금 확인 — 강의실 열기", "primary", "b_today"), B("다시 내 달라고 하기", "text", "b_reject")], "학생", note="확인하면 학생에게 봇으로 자동 알림"),
   S("b_reject", "다시 요청", "이유 하나 고르고 보내기", [T("영수증 다시 요청"), F({"label": "금액이 달라요", "kind": "radio"}, {"label": "사진이 흐려요", "kind": "radio"}, "직접 쓰기"), B("학생에게 보내기", "primary", "b_today")], "학생"),
   S("b_student", "학생 상세", "학생 한 명의 결제·진도·점수·메모", [T("김○○"), X("3급도전반 · 1/10까지 · 텔레그램 @○○○", 1), TAB(["진도", "시험", "결제", "메모"]), TB(["날짜", "수업", "완료", "점수"], 6), B("메시지 보내기", "secondary"), B("수강 그만둠 처리", "text")], "학생"),
   S("b_classes", "반", "반 목록과 모집 상태", [T("반"), B("새 반", "primary", "b_newclass"), TB(["반", "상태", "기간", "학생", "신청 마감"], 4, "b_class")], "반"),
   S("b_newclass", "새 반", "필수 5칸만, 나머지는 기본값", [T("새 반"), F("이름", "시작일", "요금", "Standard/Premium"), X("요일·시간은 기본값(월~토 19:00), 펼쳐서 바꾸기", 1), B("만들기", "primary", "b_classes")], "반"),
   S("b_class", "반 상세", "반 설정과 학생", [T("3급도전반 · 모집 중"), TAB(["학생", "설정", "그룹방"]), TB(["이름", "상태", "출석률", "점수"], 6, "b_student"), B("모집 마감", "secondary")], "반"),
  ]},
  {"id": "04", "title": "채널·설정", "desc": "자동 글·퀴즈·카드·소식을 ‘채널’ 한 화면의 일정표로. 보낼 거리 만들기는 종류 고르기 한 번.", "screens": [
   S("b_channel", "채널", "이번 주 채널에 나갈 글 한눈에", [T("채널 · 자동 운영 켜짐"), TAB(["예정", "검수 필요 5", "올린 글"]), TB(["언제", "종류", "내용", "상태"], 8), B("검수 필요 5개 보기", "primary"), B("새 글", "secondary", "b_post"), B("고정 메뉴 다시 올리기", "text", "b_menu")], "채널"),
   S("b_post", "새 글", "종류 고르고 쓰기 / AI 초안", [T("새 글"), TAB(["공지", "표현 카드", "투표", "퀴즈", "소식"]), F("내용", "보낼 곳 (채널 / 봇 / 반 그룹)", "언제"), B("초안을 AI로", "text"), B("예약하기", "primary", "b_channel")], "채널", note="'공지'도 여기로 합침"),
   S("b_menu", "채널 고정 메뉴", "채널 첫 화면 메뉴 5개", [T("채널 고정 메뉴"), L(["TOPIK 일정", "🇺🇿 접수", "🇰🇷 접수", "수준 테스트", "Story TOPIK"]), B("올리고 고정하기", "primary", "b_channel")], "채널"),
   S("b_settings", "설정", "가끔 바꾸는 것만", [T("설정"), TAB(["연락처", "TOPIK 시험 일정", "자료실", "기출"]), F("질문 받는 텔레그램 @", "결제 계좌"), B("저장", "primary")], "설정", end=True),
  ]}]}
dump("tobe-admin.json", tobe_ad)
print("ok")
