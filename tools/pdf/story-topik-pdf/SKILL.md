---
name: story-topik-pdf
description: Story TOPIK('한' 말풍선 로고) 학습 자료 PDF를 만들 때 사용 — 읽기 본문 품사별 색칠, 핵심 어휘(우즈벡어 뜻·예문), TOPIK 문제, 로고·워터마크·쪽 번호 자동.
---

# Story TOPIK 학습 자료 PDF

대표(기광우)가 읽기 자료, 학습 PDF, '꿀자료', 자료실용 PDF를 부탁하면 이 틀로 만든다.
**로고는 `assets/`에 이미 있다 — 다시 달라고 하지 않는다.** 답변은 한국어로.

## 브랜드 (항상 똑같이)
- 1쪽 머리: `assets/logo_horizontal.png` (가로 로고, 높이 11mm) + 오른쪽 "O‘qish · 자료 번호"
- 모든 쪽 가운데: `assets/symbol.png` ('한' 말풍선) 워터마크, 투명도 5%
- 마지막 쪽 끝 상자: `assets/logo_vertical.png` (세로 로고) + 안내 문구
- 바닥글: "Story TOPIK · 자료 번호 · 제목" / "쪽 / 전체"
- 색: 파랑 #0047A0 · 빨강 #CD2E3A (로고 색 그대로)
- 이름·문구·연락처(채널 주소)·워터마크 진하기는 `assets/brand.json` 한 곳에서만 바꾼다. 연락처는 대표가 정해 주기 전까지 비워 둔다.

## 콘텐츠 기준
- 본문·문제는 **새로 쓴다**. 기출 지문, 남의 교재·채널 자료를 옮기거나 '변형'하지 않는다(2차적저작물). 유형만 참고.
- 기본 수준 = **TOPIK II 3급 목표**. 우즈벡 학생의 한국 생활·유학과 이어지는 주제가 반응이 좋다.
- 색칠은 품사 4가지: `{y:명사}` `{g:동사}` `{b:형용사·부사}` `{p:표현·문법}`. 본문에 나온 순서대로 어휘 카드와 1:1로 맞춘다(스크립트가 검사함).
- 어휘 카드: 사전형, 우즈벡어 뜻, **새 예문**(본문 문장 재사용 X), 확실할 때만 ≈ 비슷한 말 / ↔ 반대말.
- 문제: 보기 2개가 답이 될 수 없는지 꼭 확인하고, 보기마다 '왜 맞고 틀린지'를 한 줄씩.
- 우즈벡어는 `uzbek-local-copy` 스킬 기준(현지스타일). 새로 쓴 뜻은 대표에게 "현지인 확인 필요"라고 알린다.

## 만드는 순서
1. 주제·수준을 정하고 `examples/reading01.json` 형식으로 내용 JSON을 쓴다 (`id`, `title`, `level`, `passage`, `vocab`, `questions`, 선택 `file`).
2. `python3 scripts/build_reading.py 내용.json 출력폴더` → 같은 이름의 .html·.pdf가 생긴다.
3. `pdftoppm -r 80 -png 결과.pdf pg` 로 쪽 그림을 열어 확인한다. 목표는 3쪽(1쪽 본문+문제, 2~3쪽 어휘+정답). 넘치면 분량을 줄이거나 어휘 수를 조정한다(글자 크기는 줄이지 않는다).
4. 결과 PDF를 대표에게 보낸다. 파일 이름은 한글 가능(띄어쓰기는 `_`).

## 필요한 것
- Chrome(google-chrome/chromium). 없으면 `scripts/pdf.js`(Playwright)로 자동 전환.
- 글꼴: Noto Sans CJK KR, Noto Serif CJK KR. 없으면 `apt-get install -y fonts-noto-cjk`.

## 백업
같은 틀이 GitHub `ghigw7600-lab/story-class` 저장소 `tools/pdf/story-topik-pdf/`에도 있다.
