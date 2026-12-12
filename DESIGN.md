---
name: Story TOPIK
---
# Design

Applies to every surface: public site (`.s`, `src/app/(site)/site.css`), student screens (`.st`), admin (`.adm`). Product truth lives in PRODUCT.md.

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
| label | #1D1D1F / #3F4356 / #626779 | text levels (all ≥4.5:1 on white) |
| line | #E4E6EE · bg-alt #F5F6FA | rules, alternate section ground |
One filled primary element per screen region.

Lesson player board (player-scoped, 2026-12-12): board green #1B3A30, chalk #F6F3EA, chalk yellow #F2D16B for circle, underline, highlight and the laser dot. Chalk pink #FF7B7B only means "wrong" (strike, wrong quiz answer) — never decoration. Logo red stays reserved for the 3급 terminus.

## Type
Pretendard Variable (Korean + Uzbek Latin). Scale 14 · 16 · 20 · 28 · 40 · 56 px. Hero H1 800 weight, -0.03em, 28px phone / 40px ≥768px. Section H2 28 (phone) / 40. Student screens: nothing under 14px. Tabular numerals for prices and times.

## Space & shape
Spacing 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96. Radius 12 controls, 16 boxes. Sections separate by ground (white / #F5F6FA) and space, not by cards. Lists are rules (2px top line) rather than boxes. Taps ≥44px, primary buttons 48px.

## Metro line component
Classroom progress only (`/class`), not on the public home. `src/components/MetroLine.tsx` — 13 stops (0 = 출발역, 12 = 종점). Stop states: done (filled blue), here (yellow fill, dark ring, 20px, plus a visible 14px label above it — never colour alone), end (red ring, 20px). Caption: from · label · to. Accessible as an ordered list inside a labelled figure.

## Motion
One authored moment per page (the lesson player's board writing). No entrance animations. Reduced motion: stop movement, keep colour/opacity feedback ≤0.15s, text instead of spinners.

## Bans
Eyebrow labels over headings, 01/02 section numbers, one-sided accent bars, gradient text, glass, emoji as icons, invented proof (photos, testimonials, counts).
