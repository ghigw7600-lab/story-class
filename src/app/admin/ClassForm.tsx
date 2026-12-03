import type { ClassRow } from "@/lib/types";
import { DAY_KO, hhmm } from "@/lib/time";

type Teacher = { tg_id: number; passport_name: string | null; tg_name: string | null };

// 반 만들기·고치기 — 칸 17개를 ① 어떤 반 ② 언제 ③ 인원·강사 로 나눔 (상태는 반 화면 위 상태 바에서만 바꿈)
// 무료반 기본값(2026-12-03 대표 결정): 최소 5명 · 정원 12명 · TOPIK 2급 이상
export default function ClassForm({ c, teachers, action, submit }: { c?: ClassRow; teachers: Teacher[]; action: (f: FormData) => Promise<void>; submit: string }) {
  return (
    <form action={action} className="card">
      {c && <input type="hidden" name="id" value={c.id} />}

      <h3 className="step">① 어떤 반</h3>
      <div className="form-grid">
        <label>반 이름 *<input className="input" name="name" required defaultValue={c?.name} placeholder="한국 생활 회화 1기" /></label>
        <label>종류<select className="input" name="kind" defaultValue={c?.kind ?? "free"}>
          <option value="free">무료 (입금 단계 없음 · 대표 승인)</option>
          <option value="paid">유료 (입금 사진 → 입금 확인)</option>
        </select></label>
        <label>성격<select className="input" name="track" defaultValue={c?.track ?? "culture"}>
          <option value="culture">한국 문화·회화 (생활·정서·예절·실전 한국어)</option>
          <option value="topik">TOPIK 준비</option>
        </select></label>
        <label>대상 급수<select className="input" name="min_level" defaultValue={String(c?.min_level ?? 2)}>
          <option value="">제한 없음</option>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>TOPIK {n}급 이상</option>)}
        </select></label>
        <label>기수<input className="input" name="term" defaultValue={c?.term ?? ""} placeholder="1기" /></label>
        <label>레벨 메모<input className="input" name="level" defaultValue={c?.level ?? ""} placeholder="(선택) 2~3급" /></label>
      </div>
      <label>학생에게 보일 소개 — 우즈벡어 (누구를 위한 반인지, TOPIK반인지 아닌지)
        <textarea className="input" name="intro_uz" rows={3} defaultValue={c?.intro_uz ?? ""} placeholder="Koreyadagi hayot, madaniyat va odob — jonli koreys tili. TOPIK tayyorgarlik emas. TOPIK 2-daraja va undan yuqori o‘quvchilar uchun." />
      </label>
      <label>학생에게 보일 소개 — 러시아어
        <textarea className="input" name="intro_ru" rows={2} defaultValue={c?.intro_ru ?? ""} placeholder="Жизнь в Корее, культура и этикет — живой корейский. Не подготовка к TOPIK. Для уровня TOPIK 2 и выше." />
      </label>

      <h3 className="step">② 언제</h3>
      <label>수업 요일
        <span className="row" style={{ marginTop: 6 }}>
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <span key={d} className="row" style={{ gap: 4 }}><input type="checkbox" name="days" value={d} defaultChecked={c?.days.includes(d)} /> {DAY_KO[d]}</span>
          ))}
        </span>
      </label>
      <div className="form-grid">
        <label>시작 시각 (학생 시간대)<input className="input" type="time" name="start_time" defaultValue={hhmm(c?.start_time)} /></label>
        <label>수업 길이 (분)<input className="input" name="minutes" inputMode="numeric" defaultValue={c?.minutes ?? 90} /></label>
        <label>시간대<select className="input" name="tz" defaultValue={c?.tz ?? "Asia/Tashkent"}>
          <option value="Asia/Tashkent">우즈벡 (타슈켄트, 한국보다 4시간 늦음)</option>
          <option value="Asia/Bishkek">키르기스 (비슈케크, 3시간 늦음)</option>
          <option value="Asia/Seoul">한국</option>
        </select></label>
        <label>신청 마감일<input className="input" type="date" name="enroll_end" defaultValue={c?.enroll_end ?? ""} /></label>
        <label>개강일<input className="input" type="date" name="starts_on" defaultValue={c?.starts_on ?? ""} /></label>
        <label>종강일<input className="input" type="date" name="ends_on" defaultValue={c?.ends_on ?? ""} /></label>
      </div>
      <p className="muted">신청 마감과 개강 사이에 1~2주 여유를 두면 승인·안내할 시간이 생겨요.</p>

      <h3 className="step">③ 인원 · 강사 · 돈</h3>
      <div className="form-grid">
        <label>최소 개강 인원<input className="input" name="min_students" inputMode="numeric" defaultValue={c?.min_students ?? 5} /></label>
        <label>정원<input className="input" name="capacity" inputMode="numeric" defaultValue={c?.capacity ?? 12} /></label>
        <label>강사 (한 번 로그인한 사람 중에서)<select className="input" name="teacher_tg" defaultValue={c?.teacher_tg ?? ""}>
          <option value="">— 아직 없음 —</option>
          {teachers.map((p) => <option key={p.tg_id} value={p.tg_id}>{p.passport_name ?? p.tg_name} ({p.tg_id})</option>)}
        </select></label>
        <label>수강료 (유료반만, 숫자)<input className="input" name="fee" inputMode="numeric" defaultValue={c?.fee ?? ""} placeholder="300000" /></label>
        <label>수강료 설명 (유료반만)<input className="input" name="fee_note" defaultValue={c?.fee_note ?? ""} placeholder="원 · 4주" /></label>
      </div>
      <label>Zoom 회의 링크 (학생에겐 안 보이고 [수업 들어가기]로만 열림)<input className="input" name="zoom_url" defaultValue={c?.zoom_url ?? ""} placeholder="https://us06web.zoom.us/j/…" /></label>
      <label>대표 메모 (학생에게 안 보임 — 강사 섭외·커리큘럼 상황 등)<textarea className="input" name="memo" rows={2} defaultValue={c?.memo ?? ""} /></label>
      <button className="btn primary">{submit}</button>
    </form>
  );
}
