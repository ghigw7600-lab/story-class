# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Primary — Uzbek students in Korean language institutes (어학당, D-4 visa), level 2 → aiming for TOPIK II level 3.** They arrive on a phone from the Telegram channel @storytopik (pinned menu) or the bot @storykorean_bot. They read Uzbek (Latin) first; Korean is what they are learning. Mobile data and small screens are the normal case.
- **Enrolled students**: open the site daily from the bot's [📘 강의실] keyboard button to take the 19:00 KST lesson, solve its questions, review mistakes.
- **The director (원장, 최유진)**: one person running everything — reviews each AI lesson before it goes out, confirms bank-transfer receipts, answers students, runs the channel. Uses PC mostly, phone sometimes. Not a developer; all admin copy is Korean.
- Secondary: the education office (교육청) reviewing the Korean pages for remote-academy registration.

## Product Purpose
A daily online TOPIK II class: every evening at 19:00 KST a ~15-minute AI board lecture (pre-generated voice + word-timed board writing, director-reviewed) plus 10 questions and 5 words, delivered to the site, the bot and the class group. Success = a level-2 student keeps the daily habit for 12 weeks and passes TOPIK II level 3; for the business, visitors from the channel convert to paid students without a person having to sell in DMs.

## Positioning
- 15 minutes a day instead of competitors' 2–4-hour Zoom sessions three times a week.
- Explanations written directly in Uzbek (not translated) with a fixed grammar-term glossary; every lesson reviewed by a licensed Korean teacher before publishing ("AI 강의 · 원장 검수").
- Mistake review (오답노트) and weekly Saturday tests built in — gaps competitors do not cover.
- Same family as the study-abroad agency STORY CONSULTING (D-4 → D-2 path).

## Operating Context
- Weekly cycle: lessons for the next week are generated the Friday before → director reviews/approves → auto-published daily 19:00 KST. Weekday themes: Mon grammar · Tue listening · Wed particles/vocab · Thu reading · Fri writing · Sat weekly test.
- Login is Telegram only (bot mini-app initData or the Telegram login widget). No passwords.
- Payment: bank transfer (domestic or overseas) → student uploads receipt photo → director confirms → classroom opens. No PG, no third-party collection.
- Questions: class private Telegram group, or the director's personal Telegram (@story_consulting). The bot does not relay questions.
- Channel pinned menu: TOPIK schedule · Uzbekistan registration (topiktashkec.uz) · Korea registration (topik.go.kr) · level test · Story TOPIK site.

## Capabilities and Constraints
- Next.js 15 App Router on Vercel (Seoul), Supabase (Seoul), server-only DB access.
- Student UI languages: Uzbek (Latin) default, Korean; Russian later. Privacy/terms Korean only. Uzbek copy needs native review before it is final.
- Prices: Standard ₩99,000 / Premium ₩180,000 per month. **Premium's difference is undecided** — do not invent its contents; show Standard as the offer and Premium as "coming soon" until decided.
- Bank account / Uzbek card details for the payment step: **not provided yet**.
- Classes: currently one test class "3급도전반" (for screen review; dates/fee to be adjusted before real use).
- Level test: 20 self-written questions (levels 1–4), about 6 minutes, no login.

## Brand Commitments
- Name: **Story TOPIK** (by STORY CONSULTING). Logo: speech-bubble mark, `public/brand/logo-h.svg` (horizontal), `logo-v.png` (vertical).
- Never claim to be an official TOPIK body or "official exam centre"; mock tests are "실전형 모의고사".
- No AI-generated person presented as the director.
- One language per screen (lesson Korean content excepted).

## Evidence on Hand
- One real sample lesson (-아서/어서 vs -(으)니까, `public/lessons/topik1-g01/`) — the only proof shown publicly for now.
- Director photo: `public/brand/director.jpg`, taken from the colleague site storytopik.com on the director's instruction (2026-12-12); whether it is a real photograph still needs the director's confirmation. No testimonials, no pass results, no student counts. **Do not fabricate any of these.**

## Product Principles
1. The daily habit is the product: the first thing an enrolled student sees is today's lesson and one button to continue.
2. Show, don't claim: let visitors watch a real lesson before asking them to pay.
3. Make payment steps visible before login; no surprises after commitment.
4. The director's time is the bottleneck: admin screens are a queue of things to finish, not a menu of tools.
5. Honest naming: "20 questions · ~6 min", "AI lecture · reviewed by director".

## Accessibility & Inclusion
- Phone-first (360–390px), cheap Android devices, mobile data: no autoplay video, light pages.
- Text ≥14px on student screens, tap targets ≥44px, contrast AA, skip link, reduced-motion respected (stop movement, keep ≤0.15s colour/opacity feedback, text instead of spinners).
