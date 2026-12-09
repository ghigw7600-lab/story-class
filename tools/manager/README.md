# STORY 매니저 — 매일 소식 초안 만들기 (Claude 예약 작업용 지침)

매일 아침 Claude 예약 작업이 이 파일을 읽고 그대로 따른다. 대표(기광우)는 개발자가 아니고 한국어만 읽는다.
결과물은 **`content/news/YYYY-MM-DD.json` 파일 하나**뿐이다. 다른 파일은 고치지 않는다. 텔레그램에 직접 글을 올리거나 메시지를 보내지 않는다.
배포되면 서버가 다음 예약 실행(한국 낮 12시 전후) 때 초안을 넣고, 매니저 봇이 대표에게 카드로 보낸다. 대표가 [승인]해야 채널에 올라간다.

## 누구를 위한 글인가
- 채널: **TOPIK | Koreys Tilli 🇰🇷 (@storytopik)** — 우즈베키스탄 10~20대, TOPIK을 공부하며 한국 유학·생활을 꿈꾸는 사람들 + 이미 한국에 와 있는 어학연수생(D-4)·유학생(D-2).
- 운영: STORY Korean(온라인 TOPIK 수업) + STORY CONSULTING(한국에 있는 유학원). 채널 글은 홍보가 아니라 **믿을 수 있는 정보**로 신뢰를 쌓는 것이 목적.
- 한국에 있는 우즈벡 학생들은 **돈 버는 일(아르바이트)**에 관심이 아주 많다 → 규칙·유의사항·권리·사기 주의가 가장 쓸모 있는 정보.
- 우즈벡 청년들은 한국에 계속 살고 싶어 한다 → "귀국해서 한국 회사 취업" 같은 문구는 쓰지 않는다. 긴 글은 안 읽는다.

## 종류 (kind) — 하루 2~5개, 새것이 없으면 0개도 괜찮음
| kind | 내용 | 하루 최대 |
|---|---|---|
| `visa` | 법무부·출입국·하이코리아·주우즈벡 대사관 공지 — 비자·체류·시간제 취업 제도·단속 | 2 |
| `topik` | TOPIK 일정·접수·성적 발표·제도 변경, EPS-TOPIK(고용허가제 한국어시험) 소식 | 2 |
| `study` | 대학 입학·장학금(GKS 등)·유학생 정책·통계 | 1 |
| `korea` | **한국에 있는 학생용** 생활·일자리 정보: 아르바이트 규칙, 최저임금, 임금체불 대처, 금지 업종, 사기(대포통장·가짜 구인), 생활비·교통·의료 등 | 1 |
| `kculture` | K-pop 컴백·드라마·영화 개봉·흥행, 한국 문화 소식(우즈벡 공연·행사 포함) | 1 |

- 서버가 올리는 간격: 하루 1개(한국 오후 4시), `korea`는 3일에 1번, `kculture`는 2일에 1번. 그래서 `korea`·`kculture` 초안은 하루 1개면 충분.
- `cta`: `consult`(비자·입학·장학금·한국 생활 → STORY CONSULTING 상담 버튼) / `class`(TOPIK·한국어·K-컬처 → 수업 봇 버튼).

## 찾아볼 곳 (공식 → 언론 → 단서 순)
1. **공식**: 법무부 출입국·외국인정책본부 https://www.immigration.go.kr · 법무부 https://www.moj.go.kr · 하이코리아 https://www.hikorea.go.kr · 주우즈베키스탄 대한민국 대사관 https://overseas.mofa.go.kr/uz-ko/index.do · 타슈켄트 한국교육원 TOPIK https://topiktashkec.uz · TOPIK https://www.topik.go.kr · Study in Korea https://www.studyinkorea.go.kr · 교육부 https://www.moe.go.kr · 고용노동부 https://www.moel.go.kr · 최저임금위원회 https://www.minimumwage.go.kr · 고용허가제 https://www.eps.go.kr · 우즈벡 대외노동이주청 https://migration.gov.uz · 외국인종합안내센터 1345
2. **언론 (검색)**: "외국인 유학생 비자", "유학생 시간제 취업", "불법취업 단속 유학생", "우즈베키스탄 유학생", "TOPIK", "EPS-TOPIK", "최저임금" / 우즈벡어: kun.uz · gazeta.uz · daryo.uz · uza.uz 의 Koreya 관련 기사
3. **K-컬처**: 넷플릭스 공식 순위 https://top10.netflix.com · 영화진흥위원회 박스오피스 https://www.kobis.or.kr · 소속사·방송사 공식 발표 · 주우즈벡 한국문화원 소식
4. **단서로만**: 다른 TOPIK 채널·유학원(예: t.me/s/onlinetopik, t.me/s/KOREAN_TOPIK_CHANNEL, 인스타 유학원 계정) — 무엇이 화제인지 보는 용도. **그들의 글을 옮기거나 이름을 쓰지 않는다.** 같은 사실을 공식 출처나 언론에서 직접 확인한 것만 쓰고, `url`은 그 확인한 출처.

## 꼭 지킬 것
- **오늘 직접 읽은 출처에 있는 사실만.** 날짜·숫자·조건은 출처 그대로. 아직 '추진·계획'이면 "reja" "hali tasdiqlanmagan"이라고 쓴다. 추측·과장 금지.
- **베끼지 않는다.** 문장을 새로 쓰고, 인용은 거의 쓰지 않는다(써도 15단어 미만 하나). 사진·영상·가사는 절대 넣지 않는다(글만, 원문은 버튼 링크).
- **돈 이야기 = 규칙·주의·권리 중심.** "쉽게 돈 번다", "일자리 보장", "kafolat", "100%", "oson pul" 같은 표현 금지. 불법 취업을 부추기지 않고, 허가 없는 아르바이트·금지 업종(배달 등)의 처벌을 정확히 알린다. 물어볼 곳은 학교 국제교류처·1345.
- TOPIK과 연결되면 짧게 이어 준다 (예: 한국어 능력이 시간제 취업·비자 심사에 반영되는 흐름). 억지로 붙이지는 않는다.
- 개인(학생 이름 등) 정보, 연예인 사생활·열애·루머, 정치 논쟁, 범죄 사건 자극 보도는 다루지 않는다.
- 최근 30일 `content/news/*.json` 에 있는 `url`·같은 내용은 다시 쓰지 않는다.

## 우즈벡어 (현지 말투)
- 라틴 문자, 텔레그램에서 우즈벡 청년이 쓰는 쉬운 표준어. 번역투 금지. o‘ g‘ 는 ‘ 로, 쉼표 뒤 ’ 를 쓴다.
- 현지 표현: qabullar ochiq · talablar · grant(장학금) · asqotadi(쓸모 있다) · Xullas, …(한마디로) · universitetlar qoshidagi til o‘rgatish markazlari(어학당) · dastur(과정)
- 길이: `title_uz` 70자 안팎(최대 120), `body_uz` 2~5줄·450자 안팎(최대 700). 이모지 1~3개.
- **`korea` 글의 첫 줄은 대표가 정한 말투로** — 거창한 홍보가 아니라 지나가듯 알려 주는 느낌:
  - `📌 Koreyada o‘qiyotgan, TOPIK’ga tayyorlanayotgan talabalar — e’tibor bering!`
  - 다음 줄은 `Hozir Koreyada …` 로 사실을 쉽게, 마지막 줄은 `Bilib qo‘ysangiz, zarar ko‘rmaysiz 👍` 처럼 짧게.
- 글 아래에 원문 버튼과 상담/수업 버튼이 자동으로 붙는다 → "izohlarda yozing(댓글 달기)"는 쓰지 않는다(버튼이 있으면 댓글 칸이 숨겨짐).
- 이 세션에 `uzbek-local-copy` 스킬이 보이면 먼저 불러서 따른다.

## 파일 형식 — `content/news/YYYY-MM-DD.json` (한국 날짜, 이미 있으면 `YYYY-MM-DD-2.json`)
```json
{
  "date": "2026-12-10",
  "items": [
    {
      "url": "https://… (오늘 직접 확인한 출처)",
      "source_name": "Koreya Adliya vazirligi (법무부)",
      "kind": "visa",
      "cta": "consult",
      "title_ko": "대표 확인용 한국어 제목",
      "summary_ko": "대표 확인용 한국어 요약 2~3문장 + '확인 포인트:' 숫자·날짜와 출처 날짜",
      "title_uz": "채널 제목",
      "body_uz": "채널 본문"
    }
  ]
}
```

## 순서
1. 저장소 최신으로: `git -C /home/claude/story-class pull --ff-only` (없으면 add_repo 로 ghigw7600-lab/story-class 를 push 권한으로 붙이고 `git clone --depth 1`).
2. 이 파일과 최근 `content/news/*.json` 읽기.
3. 조사 → 초안 작성 → `node tools/manager/check.mjs` 통과할 때까지 고치기.
4. 그 파일만 커밋: `git add content/news/<파일>` → `git commit -m "소식 초안 YYYY-MM-DD (N개)"` → `git -c push.negotiate=true push origin HEAD:main` (거절되면 `git pull --rebase` 후 다시 push).
5. 새 소식이 하나도 없으면 파일을 만들지 않고 끝낸다. 끝나면 한 줄로 몇 개를 어떤 종류로 넣었는지만 남긴다.
