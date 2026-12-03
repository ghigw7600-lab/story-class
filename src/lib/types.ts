export type ClassStatus = "draft" | "waitlist" | "open" | "running" | "closed" | "cancelled";
export type ClassRow = {
  id: string; name: string; level: string | null; term: string | null; days: number[]; start_time: string | null;
  minutes: number; tz: string; starts_on: string | null; ends_on: string | null; capacity: number;
  fee: number | null; fee_note: string | null; zoom_url: string | null; teacher_tg: number | null;
  status: ClassStatus; created_at: string;
  kind: "free" | "paid"; track: "culture" | "topik"; min_level: number | null; min_students: number | null;
  enroll_end: string | null; intro_uz: string | null; intro_ru: string | null; memo: string | null;
};
export type Enrollment = {
  id: string; class_id: string; tg_id: number; status: "applied" | "proof" | "active" | "dropped" | "rejected";
  proof_path: string | null; proof_at: string | null; paid_amount: number | null; paid_note: string | null;
  confirmed_at: string | null; created_at: string; reason?: string | null;
};
export const CLASS_COLS = "id,name,level,term,days,start_time,minutes,tz,starts_on,ends_on,capacity,fee,fee_note,zoom_url,teacher_tg,status,created_at,kind,track,min_level,min_students,enroll_end,intro_uz,intro_ru,memo";
export const ENROLL_COLS = "id,class_id,tg_id,status,proof_path,proof_at,paid_amount,paid_note,confirmed_at,created_at,reason";
