import { requireMe } from "@/lib/session";
import { db } from "@/lib/db";
import { t } from "@/lib/i18n";
import { CLASS_COLS, type ClassRow, type Enrollment } from "@/lib/types";
import { DAY_UZ, hhmm } from "@/lib/time";
import JoinButton from "@/components/JoinButton";
import { saveProfile, applyClass, uploadProof } from "./actions";
import { ProofInput, SendButton } from "./ProofInput";
import { levelRequired, myLevel, payDeadline, payOpen, kstShort } from "@/lib/enroll";

const MSG: Record<string, { uz: string; ru: string; kind?: "ok" | "err" }> = {
  applied: { uz: "Ariza qabul qilindi. 24 soat ichida to'lov chekini yuboring — aks holda ariza bekor bo'ladi.", ru: "Заявка принята. Отправьте чек в течение 24 часов — иначе заявка отменится.", kind: "ok" },
  free_applied: { uz: "Arizangiz qabul qilindi ✅ Tez orada shu botda javob beramiz.", ru: "Заявка принята ✅ Скоро ответим в этом боте.", kind: "ok" },
  proof: { uz: "Kursga yozilish yakunlandi ✅ To'lov tasdiqlangach darslar ochiladi va botga xabar keladi.", ru: "Запись оформлена ✅ После подтверждения оплаты уроки откроются, придёт сообщение в бот.", kind: "ok" },
  expired: { uz: "To'lov muddati (24 soat) o'tib ketdi. Qaytadan yozilishingiz mumkin.", ru: "Срок оплаты (24 часа) истёк. Можно записаться снова.", kind: "err" },
  level: { uz: "Avval daraja testini topshiring — natija botga yuborilgach yozilish ochiladi.", ru: "Сначала пройдите тест уровня — после отправки результата в бот запись откроется.", kind: "err" },
  full: { uz: "Bu guruhda joy qolmagan.", ru: "В этой группе нет мест.", kind: "err" },
  closed: { uz: "Bu guruhga yozilish yopilgan.", ru: "Запись в эту группу закрыта.", kind: "err" },
  name: { uz: "Ismni pasportdagidek lotin harflarida yozing.", ru: "Напишите имя латиницей, как в паспорте.", kind: "err" },
  nofile: { uz: "Rasmni tanlang.", ru: "Выберите фото.", kind: "err" },
  big: { uz: "Rasm juda katta (4MB gacha). Skrinshot yuklang.", ru: "Фото слишком большое (до 4 МБ). Загрузите скриншот.", kind: "err" },
  upload: { uz: "Yuklashda xatolik. Qaytadan urinib ko'ring.", ru: "Ошибка загрузки. Попробуйте ещё раз.", kind: "err" },
  no_zoom: { uz: "Dars havolasi hali qo'yilmagan. Administratorga yozing.", ru: "Ссылка на урок ещё не добавлена. Напишите администратору.", kind: "err" },
  not_active: { uz: "To'lov tasdiqlangandan keyin darsga kirishingiz mumkin.", ru: "Вход на урок откроется после подтверждения оплаты.", kind: "err" },
};

const sched = (c: ClassRow, lang: string) =>
  `${c.days.map((d) => DAY_UZ[d]).join(", ")} ${hhmm(c.start_time)} (${c.minutes} min) · ${t(lang, "tashkent")}`;
const money = (c: ClassRow) => (c.fee != null ? `${Number(c.fee).toLocaleString("ru-RU")}${c.fee_note ? ` · ${c.fee_note}` : ""}` : c.fee_note ?? "—");

export default async function Home({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const me = await requireMe();
  const L = me.lang === "ru" ? "ru" : "uz";
  const { m } = await searchParams;
  const msg = m ? MSG[m] : null;

  const head = null; // 머리·탭은 (student)/layout

  // 처음 들어온 학생: 여권 이름부터
  if (!me.passport_name) {
    return (
      <>{head}
        <div className="wrap">
          <h1>{t(L, "hello")}, {me.tg_name}!</h1>
          {msg && <div className={`notice ${msg.kind ?? ""}`}>{msg[L]}</div>}
          <form action={saveProfile} className="card">
            <p><b>{t(L, "profile_title")}</b></p>
            <label>{t(L, "passport_name")}<input className="input" name="passport_name" required placeholder="KARIMOV AZIZBEK" autoCapitalize="characters" /></label>
            <label>{t(L, "phone")}<input className="input" name="phone" inputMode="tel" placeholder="+998 90 123 45 67" /></label>
            <button className="btn primary big">{t(L, "save")}</button>
          </form>
        </div>
      </>
    );
  }

  const [{ data: mine }, { data: classes }] = await Promise.all([
    db().from("enrollments").select("id,class_id,tg_id,status,proof_path,proof_at,paid_amount,paid_note,confirmed_at,created_at").eq("tg_id", me.tg_id).not("status", "in", "(dropped,rejected)"),
    db().from("classes").select(CLASS_COLS).in("status", ["waitlist", "open", "running"]).order("starts_on", { ascending: true }),
  ]);
  const cls = new Map(((classes ?? []) as ClassRow[]).map((c) => [c.id, c]));
  // 입금 기한(24시간)이 지난 '입금 대기'는 내 반에서 빼고 다시 신청할 수 있게 (예약 실행이 곧 정리함)
  const myEnroll = ((mine ?? []) as Enrollment[]).filter((e) => !(e.status === "applied" && cls.get(e.class_id)?.kind !== "free" && !payOpen(e.created_at)));
  const needLevel = me.role !== "owner" && (await levelRequired()) && !(await myLevel(me.tg_id));
  // 거절된 반은 다시 신청 못 하게 목록에서도 뺌
  const { data: rej } = await db().from("enrollments").select("class_id").eq("tg_id", me.tg_id).eq("status", "rejected");
  const mineIds = new Set([...myEnroll.map((e) => e.class_id), ...(rej ?? []).map((r) => r.class_id)]);
  const todayTk = new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
  const openList = ((classes ?? []) as ClassRow[]).filter((c) => c.status === "open" && !mineIds.has(c.id) && (!c.enroll_end || c.enroll_end >= todayTk));
  // 남은 자리
  const { data: act } = openList.length
    ? await db().from("enrollments").select("class_id").in("class_id", openList.map((c) => c.id)).eq("status", "active")
    : { data: [] as { class_id: string }[] };
  const taken = new Map<string, number>();
  (act ?? []).forEach((r) => taken.set(r.class_id, (taken.get(r.class_id) ?? 0) + 1));

  return (
    <>{head}
      <div className="wrap">
        <h1>{t(L, "hello")}, {me.passport_name}!</h1>
        {msg && <div className={`notice ${msg.kind ?? ""}`}>{msg[L]}</div>}

        <h2>{t(L, "my_classes")}</h2>
        {!myEnroll.length && <p className="muted">{t(L, "no_classes")}</p>}
        {myEnroll.map((e) => {
          const c = cls.get(e.class_id);
          if (!c) return null;
          return (
            <div key={e.id} className="card">
              <div className="row">
                <b className="grow">{c.name}</b>
                <span className={`badge ${e.status === "active" ? "ok" : "check"}`}>{t(L, e.status === "active" ? "active" : c.kind === "free" ? "wait_approve" : e.status === "proof" ? "proof_sent" : "applied")}</span>
              </div>
              <p className="muted">{t(L, "schedule")}: {sched(c, L)}</p>
              {e.status === "active" ? (
                <>
                  <JoinButton id={c.id} className="btn primary big" label={`🎥 ${t(L, "join")}`} />
                  <p className="muted" style={{ textAlign: "center" }}>{t(L, "join_hint")}</p>
                </>
              ) : c.kind === "free" ? (
                <p className="muted">{t(L, "wait_approve_hint")}</p>
              ) : (
                <form action={uploadProof}>
                  <input type="hidden" name="enrollment_id" value={e.id} />
                  <p className="muted">{t(L, "fee")}: {money(c)}</p>
                  {e.status === "applied" ? <p className="muted">{L === "ru" ? "Оплатить до" : "To'lov muddati"}: <b>{kstShort(payDeadline(e.created_at))}</b> {L === "ru" ? "(по Корее)" : "(Koreya vaqti)"}</p> : null}
                  <ProofInput label={t(L, "upload_proof")} busy={L === "ru" ? "Фото уменьшается…" : "Rasm kichraytirilmoqda…"} big={L === "ru" ? "Файл слишком большой. Сделайте скриншот и загрузите его." : "Fayl juda katta. Skrinshot olib, uni yuklang."} />
                  <SendButton label={t(L, "send")} sending={L === "ru" ? "Отправляется…" : "Yuborilmoqda…"} />
                </form>
              )}
            </div>
          );
        })}

        {openList.length > 0 && <h2>{t(L, "open_classes")}</h2>}
        {openList.length > 0 && needLevel ? (
          <div className="notice">
            {L === "ru" ? "Чтобы записаться, сначала пройдите тест уровня (20 вопросов · ~6 минут) и нажмите кнопку отправки результата в бот." : "Yozilish uchun avval daraja testini topshiring (20 savol · ~6 daqiqa) va natijani botga yuborish tugmasini bosing."}
            <p style={{ marginTop: 8 }}><a className="btn primary" href="/uz/level">{L === "ru" ? "Пройти тест" : "Testni boshlash"}</a></p>
          </div>
        ) : null}
        {openList.map((c) => {
          const left = c.capacity - (taken.get(c.id) ?? 0);
          return (
            <form key={c.id} action={applyClass} className="card">
              <input type="hidden" name="class_id" value={c.id} />
              <div className="row">
                <b className="grow">{c.name}</b>
                {c.kind === "free" && <span className="badge bad">{t(L, "free")}</span>}
                {c.min_level ? <span className="badge">{t(L, "level_from").replace("{n}", String(c.min_level))}</span> : null}
              </div>
              {(L === "ru" ? c.intro_ru || c.intro_uz : c.intro_uz || c.intro_ru) && <p style={{ whiteSpace: "pre-wrap" }}>{L === "ru" ? c.intro_ru || c.intro_uz : c.intro_uz || c.intro_ru}</p>}
              <p className="muted">
                {t(L, "schedule")}: {sched(c, L)}<br />
                {c.starts_on && <>{c.starts_on}{c.ends_on ? ` ~ ${c.ends_on}` : ""}<br /></>}
                {c.enroll_end && <>{t(L, "enroll_until")}: {c.enroll_end}<br /></>}
                {c.kind !== "free" && <>{t(L, "fee")}: {money(c)} · </>}{t(L, "seats")}: {Math.max(left, 0)}/{c.capacity}
              </p>
              {c.kind === "free" && <p className="muted">⚠ {t(L, "free_rule")}</p>}
              <button className={`btn big ${needLevel ? "" : "primary"}`} disabled={left <= 0 || needLevel}>{left > 0 ? t(L, "apply") : t(L, "full")}</button>
            </form>
          );
        })}

        <form action="/api/auth/logout" method="post" style={{ marginTop: 32, textAlign: "center" }}>
          <button className="btn small">{t(L, "logout")}</button>
        </form>
      </div>
    </>
  );
}
