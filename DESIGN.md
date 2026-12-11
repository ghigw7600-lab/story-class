---
name: Story TOPIK
---
# Design

Applies to every surface: public site (`.s`, `src/app/(site)/site.css`), student screens (`.st`), admin (`.adm`). Product truth lives in PRODUCT.md.

## World
A calm, professional Korean-education site with one witty signature: **the 12-week metro line** (출발역 2급 → 종점 3급, one station per week). The line appears where progress means something (home hero, classroom progress, class attendance). Nothing else is costumed as a subway: no station-sign headers, no ticket UI, no train icons.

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

## Type
Pretendard Variable (Korean + Uzbek Latin). Scale 14 · 16 · 20 · 28 · 40 · 56 px. Hero H1 800 weight, -0.03em, 28px phone / 40px ≥768px. Section H2 28 (phone) / 40. Student screens: nothing under 14px. Tabular numerals for prices and times.

## Space & shape
Spacing 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96. Radius 12 controls, 16 boxes. Sections separate by ground (white / #F5F6FA) and space, not by cards. Lists are rules (2px top line) rather than boxes. Taps ≥44px, primary buttons 48px.

## Metro line component
`src/app/(site)/views/MetroLine.tsx` — 13 stops (0 = 출발역, 12 = 종점). Stop states: done (filled blue), here (yellow fill, dark ring, 20px), end (red ring, 20px). Caption: from · label · to. Accessible as an ordered list inside a labelled figure.

## Motion
One authored moment per page (the lesson player's board writing). No entrance animations. Reduced motion: stop movement, keep colour/opacity feedback ≤0.15s, text instead of spinners.

## Bans
Eyebrow labels over headings, 01/02 section numbers, one-sided accent bars, gradient text, glass, emoji as icons, invented proof (photos, testimonials, counts).
