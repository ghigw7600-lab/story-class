// TOPIK 수준 테스트 (2026-12-10) — 채널 메뉴 [🧪 Darajamni bilish]로 들어옴. 로그인 없음.
// 20문항 = 1급 5 · 2급 5 · 3급 5 · 4급 5 (문법·어휘, 자체 작성 — 기출 아님). 듣기·쓰기는 안 봄.
// 판정: 아래 급부터 차례로 5문항 중 3개 이상 맞히면 그 급 통과. 처음 떨어진 곳에서 멈춤.
// 우즈벡어 문구는 현지인 확인 필요.

export type LevelQ = { band: 1 | 2 | 3 | 4; q: string; choices: string[]; answer: number };

export const LEVEL_QS: LevelQ[] = [
  { band: 1, q: "저는 학생(    ). 한국어를 공부해요.", choices: ["이에요", "예요", "을", "는"], answer: 0 },
  { band: 1, q: "책상 위에 사과가 세 (    ) 있어요.", choices: ["명", "권", "개", "장"], answer: 2 },
  { band: 1, q: "어제 친구를 (    ).", choices: ["만나요", "만났어요", "만날 거예요", "만나세요"], answer: 1 },
  { band: 1, q: "배가 고파요. 그래서 밥을 (    ).", choices: ["자요", "읽어요", "먹어요", "입어요"], answer: 2 },
  { band: 1, q: "도서관에서 책을 (    ).", choices: ["빌려요", "마셔요", "타요", "불러요"], answer: 0 },

  { band: 2, q: "비가 (    ) 우산을 가져가세요.", choices: ["오지만", "오니까", "오거나", "오고"], answer: 1 },
  { band: 2, q: "한국어를 잘하(    ) 매일 연습해요.", choices: ["면서", "는데", "려고", "지만"], answer: 2 },
  { band: 2, q: "내일 시간이 있(    ) 같이 영화를 봐요.", choices: ["으면", "어서", "지만", "는데"], answer: 0 },
  { band: 2, q: "한국에서 등산을 (    ) 적이 있어요?", choices: ["하는", "할", "하던", "해 본"], answer: 3 },
  { band: 2, q: "이 음식은 조금 맵(    ) 정말 맛있어요.", choices: ["어서", "지만", "으니까", "으려고"], answer: 1 },

  { band: 3, q: "회의가 끝나(    ) 바로 연락드리겠습니다.", choices: ["는 대로", "는 바람에", "는 데다가", "는 반면에"], answer: 0 },
  { band: 3, q: "길이 막히(    ) 약속 시간에 늦었어요.", choices: ["는 대로", "도록", "는 바람에", "더니"], answer: 2 },
  { band: 3, q: "감기에 걸리지 않(    ) 손을 자주 씻으세요.", choices: ["더니", "도록", "느라고", "자마자"], answer: 1 },
  { band: 3, q: "숙제를 하(    ) 친구 전화를 못 받았어요.", choices: ["도록", "는 대로", "느라고", "던"], answer: 2 },
  { band: 3, q: "밑줄 친 부분과 뜻이 비슷한 것: 수업이 [끝나자마자] 집에 갔어요.", choices: ["끝나고 바로", "끝나더니", "끝나느라고", "끝나도록"], answer: 0 },

  { band: 4, q: "열심히 준비했(    ) 시험에 떨어졌어요.", choices: ["길래", "는데도", "더라도", "다면"], answer: 1 },
  { band: 4, q: "그 사람은 다 알면서 모르는 (    ) 했어요.", choices: ["만큼", "탓", "김에", "척"], answer: 3 },
  { band: 4, q: "마트에 가는 (    ) 우유 좀 사다 주세요.", choices: ["김에", "탓에", "척", "만큼"], answer: 0 },
  { band: 4, q: "요즘 너무 바빠서 밥 먹을 시간도 없을 (    )예요.", choices: ["김", "척", "정도", "탓"], answer: 2 },
  { band: 4, q: "대학 진학률이 높아지(    ) 취업 경쟁도 치열해지고 있다.", choices: ["느라고", "면서", "더니", "도록"], answer: 1 },
];

/** 0 = 1급 준비 단계, 1~4 = 그 급 수준 (4 = 4급 이상) */
export function judge(picks: number[]): { level: 0 | 1 | 2 | 3 | 4; score: number; byBand: number[] } {
  const byBand = [0, 0, 0, 0];
  LEVEL_QS.forEach((q, i) => { if (picks[i] === q.answer) byBand[q.band - 1]++; });
  let level: 0 | 1 | 2 | 3 | 4 = 0;
  for (let b = 0; b < 4; b++) { if (byBand[b] >= 3) level = (b + 1) as 1 | 2 | 3 | 4; else break; }
  return { level, score: byBand.reduce((a, b) => a + b, 0), byBand };
}
