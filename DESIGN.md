---
name: Story TOPIK
---
# Design

Applies to every surface: public site (`.s`, `src/app/(site)/site.css`), student screens (`.st`), admin (`.adm`). Product truth lives in PRODUCT.md.

## Visual reference (2026-12-14, owner decision)
**The public site follows speak.com/ko's measured values, not invented motifs.** Every attempt to build a look from our own ideas (metro line, chalk motifs) came out amateur; Speak is a Korean-language AI-tutor site tuned by a professional team. Keep our content, logo blue and the real lesson player; take Speak's numbers for everything else. When adding a section, open speak.com/ko, find the closest section and match it before inventing anything.

Measured (1440 / 390): H1 56/600, -0.04em, line-height 1.1 (phone 32/700) · section H2 48/600 centred, -0.03em (phone 32) · sub text 16/24 muted, centred · feature title 40/600 (phone 28) · section padding 160 (phone 96) · grounds #FFFFFF / #F5F5F5 alternating · pill buttons, primary 60px tall, 16/600 · floating pill header (white, radius 999, shadow 0 2px 5px rgba(0,0,0,.2)) · cards white, radius 24, shadow 0 4px 90px rgba(0,0,0,.06) · feature panels radius 40 on pale blue tints with a real product fragment inside · big figures 48/500, -0.05em · footer = a blue rounded card (radius 32) with the brand name set huge in white. Hero (2026-12-15, owner chose the usehallmark.com hero): headline, one sentence and actions centred; below them a fan of real student-screen captures (public/home/*.webp, recaptured when the student screens change) — centre = the playable LessonPlayer, phones 184px ±436px rotate ±3deg drop 32px (clear 24px gap from the centre), desktop cards 440px ±640px rotate ±6deg drop 96px tucked behind the phones, flat (no 3D perspective), one shadow token --shadow-lift, one entrance on load; scaled by one unit --u (1 / .82); under 768px only the centre lesson shows (side slivers read as clutter). Text rhythm: h1→sentence 16, sentence→price row 32, price→actions 24, actions→fan 64, overflow-x clip.

## World
A calm, professional Korean-education site whose hero is **the real product: the chalkboard lesson** (board preview drawn before play), with one useful line under it: **the next TOPIK date and its D-day** (from exam_events). No borrowed metaphors (2026-12-12: the metro-line concept was dropped from the home — it came from a random concept card, not from the students or the product). The 12-week line survives only as the classroom progress bar.

## Colour (Restrained, logo-derived)
| Token | Value | Use |
|---|---|---|
| primary | #0047A0 (logo blue) | the line, primary buttons, links |
| primary-strong | #003478 | hover/pressed |
| primary-weak | #EAF1FB | quiet tinted surfaces |
| terminus | #CD2E3A (logo red); text #B3202B | only the 3급 terminus |
| here | #F2B705 | only "you are here / today"; also text selection |
| ink | #12205A | headings and strong text (Speak navy, same family as logo blue) |
| muted | #646B8A | secondary text (Speak's #8990AD darkened to pass 4.5:1) |
| tint-1/2/3 | #DCE6F7 / #E6EEFA / #EFF4FC | feature panels only |
| label | #1D1D1F / #3F4356 / #626779 | body text levels (all ≥4.5:1 on white) |
| line | #E6E8EF · bg-alt #F5F5F5 | rules, alternate section ground |
One filled primary element per screen region.

Lesson player board (player-scoped, 2026-12-12): board green #1B3A30, chalk #F6F3EA, chalk yellow #F2D16B for circle, underline, highlight and the laser dot. Chalk pink #FF7B7B only means "wrong" (strike, wrong quiz answer) — never decoration. Logo red stays reserved for the 3급 terminus.

## Type
Pretendard Variable (Korean + Uzbek Latin), as Speak. Scale 14 · 16 · 20 · 28 · 32 · 40 · 48 · 56 px. Hero H1 32 phone / 48 ≥768 / 56 ≥1200 (Uzbek 52). Section H2 32 phone / 48. Student screens: nothing under 14px. Tabular numerals for prices and times.

## Space & shape
Spacing 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128 · 160. Radius 999 buttons, 24 cards, 40 feature panels, 16 photos and small fragments. Sections separate by ground (white / #F5F5F5) and 160px of space. Taps ≥44px, primary buttons 60px.

## Metro line component
Classroom progress only (`/class`), not on the public home. `src/components/MetroLine.tsx` — 13 stops (0 = 출발역, 12 = 종점). Stop states: done (filled blue), here (yellow fill, dark ring, 20px, plus a visible 14px label above it — never colour alone), end (red ring, 20px). Caption: from · label · to. Accessible as an ordered list inside a labelled figure.

## Motion
One authored moment per page (the lesson player's board writing). No entrance animations. Reduced motion: stop movement, keep colour/opacity feedback ≤0.15s, text instead of spinners.

## Bans
Eyebrow labels over headings, 01/02 section numbers, one-sided accent bars, gradient text, glass, emoji as icons, invented proof (photos, testimonials, counts).
