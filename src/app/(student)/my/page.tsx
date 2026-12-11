import Link from "next/link";
import type { Metadata } from "next";
import { requireMe } from "@/lib/session";
import { myClass, visibleLessons, myProgress, lessonState, daysLeft, sLang } from "@/lib/student";
import { classGroupLinks, directContact } from "@/lib/questions";
import { switchLang } from "./actions";
import { enrollView, payDeadline, kstShort } from "@/lib/enroll";

// 내 정보 (2026-12-11 개편) — 내 수강 상태 · 숫자 3개 · 도움(그룹방·1:1) · 설정. 수업·복습은 탭에 있으니 뺐다
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Story TOPIK" };

const T = {
  ko: {
    hi: (n: string) => `안녕하세요, ${n}님`,
    st: { active: "수강 중", proof: "수강 신청 완료 · 입금 확인 중", applied: "입금 대기", free_wait: "신청 확인 중", none: "아직 수강 신청된 반이 없어요" },
    until: (d: string) => `${d}(한국 시간)까지 입금 사진을 보내 주세요`, payNow: "입금 사진 보내기",
    left: (n: number) => (n >= 0 ? `종강까지 ${n}일` : "종강"),
    done: "완료한 수업", avg: "평균 점수", words: "배운 단어",
    pay: "수강 신청 · 입금", paySub: "반 신청, 입금 사진 보내기",
    group: "반 그룹방", groupSub: "모르는 건 여기서 물어보세요",
    dm: "원장님께 1:1", dmSub: "그룹에서 묻기 어려운 것",
    site: "홈페이지 보기", siteSub: "과정 · 요금 · 자주 묻는 질문",
    lang: "언어", langSub: "O‘zbekchaga o‘tish", logout: "로그아웃",
  },
  uz: {
    hi: (n: string) => `Assalomu alaykum, ${n}`,
    st: { active: "O‘qimoqda", proof: "Kursga yozilish yakunlandi · to‘lov tekshirilmoqda", applied: "To‘lov kutilmoqda", free_wait: "Ariza ko‘rib chiqilmoqda", none: "Hali kursga yozilmagansiz" },
    until: (d: string) => `${d} gacha (Koreya vaqti) to‘lov chekini yuboring`, payNow: "To‘lov chekini yuborish",
    left: (n: number) => (n >= 0 ? `Kurs tugashiga ${n} kun` : "Kurs tugagan"),
    done: "Tugatilgan darslar", avg: "O‘rtacha ball", words: "O‘rganilgan so‘zlar",
    pay: "Kursga yozilish · to‘lov", paySub: "Guruh tanlash, to‘lov chekini yuborish",
    group: "Guruh chati", groupSub: "Tushunmagan joyingizni shu yerda so‘rang",
    dm: "Direktorga shaxsan yozish", dmSub: "Guruhda so‘rash noqulay bo‘lsa",
    site: "Saytni ko‘rish", siteSub: "Kurs · narx · savollar",
    lang: "Til", langSub: "한국어로 보기", logout: "Chiqish",
  },
};

const Ic = ({ d }: { d: React.ReactNode }) => (
  <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const Go = () => <svg className="go" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>;

export default async function My() {
  const me = await requireMe();
  const owner = me.role === "owner";
  const L = sLang(me);
  const t = T[L];
  const [cls, lessons, prog, groups, dm] = await Promise.all([
    owner ? null : myClass(me.tg_id), visibleLessons(owner), myProgress(me.tg_id), classGroupLinks(me.tg_id), directContact(),
  ]);
  const active = owner || cls?.status === "active";
  const done = lessons.filter((d) => lessonState(d, prog.get(d.id)).state === "done").length;
  const scored = lessons.map((d) => ({ d, p: prog.get(d.id) })).filter((x) => x.p?.score != null && x.d.questions.length);
  const avg = scored.length ? Math.round((scored.reduce((a, x) => a + (x.p!.score! / x.d.questions.length) * 10, 0) / scored.length) * 10) / 10 : null;
  const words = active ? lessons.reduce((a, d) => a + d.words.length, 0) : 0;
  const left = daysLeft(cls?.ends_on ?? null);
  const name = me.passport_name || me.tg_name || "";
  // 내 신청 상태 — 쇼핑몰 주문 내역처럼: 입금 대기 → 수강 신청 완료·입금 확인 중 → 수강 중
  const v = enrollView(cls);
  const status = owner ? "" : v === "none" ? t.st.none : `${cls!.name} · ${t.st[v]}${v === "active" && left != null ? ` · ${t.left(left)}` : ""}`;

  return (
    <>
      <div className="hello pg-h">
        <h1>{t.hi(name)}</h1>
        {status ? <p>{status}</p> : null}
      </div>
      {v === "applied" && cls ? (
        <section className="panel now" aria-label={t.st.applied}>
          <div><p className="meta">{t.until(kstShort(payDeadline(cls.created_at)))}</p></div>
          <Link className="st-btn primary" href="/home">{t.payNow}</Link>
        </section>
      ) : null}

      <dl className="panel stats my-stats">
        <div><dt>{t.done}</dt><dd>{done}/{lessons.length}</dd></div>
        <div><dt>{t.avg}</dt><dd>{avg == null ? "—" : `${avg}/10`}</dd></div>
        <div><dt>{t.words}</dt><dd>{words}</dd></div>
      </dl>

      <ul className="menu">
        <li><Link href="/home">
          <Ic d={<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /></>} />
          <span className="tx"><b>{t.pay}</b><span>{t.paySub}</span></span><Go />
        </Link></li>
        {groups.map((g) => (
          <li key={g.link}><a href={g.link} target="_blank" rel="noopener">
            <Ic d={<><path d="M4 5h16v11H9l-5 4V5Z" /></>} />
            <span className="tx"><b>{t.group} · {g.name}</b><span>{t.groupSub}</span></span><Go />
          </a></li>
        ))}
        {dm ? (
          <li><a href={`https://t.me/${dm}`} target="_blank" rel="noopener">
            <Ic d={<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" /></>} />
            <span className="tx"><b>{t.dm}</b><span>{t.dmSub}</span></span><Go />
          </a></li>
        ) : null}
      </ul>

      <ul className="menu my-menu2">
        <li><Link href={L === "uz" ? "/uz?home=1" : "/?home=1"}>
          <Ic d={<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9Z" /></>} />
          <span className="tx"><b>{t.site}</b><span>{t.siteSub}</span></span><Go />
        </Link></li>
        <li><form action={switchLang}>
          <input type="hidden" name="lang" value={L === "uz" ? "ko" : "uz"} />
          <button type="submit">
            <Ic d={<><path d="M4 5h8M8 3v2M5.5 5c.5 3 3 6 6.5 7.5M10.5 5c-.5 3-3 6-6.5 7.5" /><path d="M13 21l4-9 4 9M14.5 18h5" /></>} />
            <span className="tx"><b>{t.lang}</b><span lang={L === "uz" ? "ko" : "uz"}>{t.langSub}</span></span>
          </button>
        </form></li>
        <li><form action="/api/auth/logout" method="post">
          <button type="submit">
            <Ic d={<><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" /></>} />
            <span className="tx"><b>{t.logout}</b></span>
          </button>
        </form></li>
      </ul>
    </>
  );
}
