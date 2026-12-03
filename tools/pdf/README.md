# 자료실 PDF 만들기 (2026-12-03)

우리가 직접 만든 연습문제로 PDF를 만들어 봇 자료실에 올림 (공식 기출 PDF는 저작권 때문에 올리지 않음).

1. `python3 parse_writing.py` → seed SQL의 쓰기 51·52 문제를 items.json으로
2. `python3 build_writing.py` → writing51-52.html
3. `node html2pdf.js $PWD/writing51-52.html $PWD/TOPIK_II_쓰기_51-52번_연습26개_STORY.pdf` (Playwright·Chromium 필요, 글꼴은 Google Fonts Noto Sans KR)

대표: 봇에 PDF 파일 + 캡션 `#쓰기 #51쓰기 #52쓰기 TOPIK II 51–52 yozish mashqlari (26 ta + javoblar)` → 자료실 저장 → 화요일 '이번 주 자료실' 글에 자동 소개.
