-- 2027 TOPIK 시행계획(교육부 공고 제2026-419호, 2026-11-06) 반영 — 대표가 SQL Editor에서 한 번 실행
-- ① 우리 2027 예상 일정이 공고와 날짜·성적 발표일까지 모두 일치 → 메모만 갱신 (우즈벡 시행 여부·접수일은 여전히 topiktashkec.uz 공지 후 [✔ 공식 확인함])
update exam_events set note = '교육부 공고(2026-11-06) 아시아 시행일과 일치. ' || coalesce(note, '')
 where exam_date in ('2027-04-11','2027-05-16','2027-07-04','2027-10-17','2027-11-14','2027-03-20','2027-06-12','2027-08-28')
   and coalesce(note, '') not like '교육부 공고(2026-11-06)%';
-- 공고에 새로 있는 해외(아시아) IBT 21·22회 — 우즈벡은 지금까지 3·6·9월만 시행해서 예상으로만 추가
insert into exam_events (name, place, exam_date, result_date, link, confirmed, note)
select v.* from (values
 ('21-TOPIK (IBT)', 'O‘zbekiston', date '2027-10-23', date '2027-11-12', 'https://topiktashkec.uz', false, '교육부 공고(2026-11-06) 아시아 IBT 10/23(토). 우즈벡은 지금까지 IBT 3·6·9월만 → 시행 여부 미확인.'),
 ('22-TOPIK (IBT)', 'O‘zbekiston', date '2027-11-27', date '2027-12-17', 'https://topiktashkec.uz', false, '교육부 공고(2026-11-06) 아시아 IBT 11/27(토). 우즈벡 시행 여부 미확인.')
) as v(name, place, exam_date, result_date, link, confirmed, note)
where not exists (select 1 from exam_events e where e.exam_date = v.exam_date);

-- ② 공고의 응시자 준수사항으로 만든 TOPIK 요령 5개 — 팁 창고 맨 앞(sort 50~)으로
insert into daily_cards (kind, tag, body_ko, body_uz, sort) values
('tip', 'tip', '원서 사진 규격', 'Ro‘yxatdan o‘tishda rasm sababli rad etilmang! Rasmiy talab:

📸 3.5 × 4.5 sm, rangli, oxirgi 6 oy ichida tushgan
👀 Ko‘z ochiq — soch yoki ko‘zoynak ramkasi ko‘zni yopmasin
🧢 Bosh kiyimsiz
⬜ Fon bir xil rangda, orqada hech narsa yo‘q
🚫 Rasmni dastur bilan o‘zgartirish (filtr, retush) mumkin emas

⚠️ Tuzatish muddati tugagach, rasmni almashtirib bo‘lmaydi.', 50),
('tip', 'tip', '시험장 반입 금지 물품', 'Imtihonga nimani OLIB KIRISH MUMKIN EMAS? 🚫

📱 Telefon, aqlli soat, AI ko‘zoynak
⌚ ODDIY (analog) qo‘l soati ham taqiqlangan!
🎧 Bluetooth quloqchin, elektron lug‘at, kalkulyator
🔋 Powerbank, elektron sigaret

✅ Hammasini O‘CHIRIB, 1-darsdan oldin nazoratchiga topshiring.
⚠️ Tanaffusda ham yoningizda topilsa — natija bekor qilinadi. AI tarjima/yozish qurilmasi bo‘lsa — 2 yil imtihon topshira olmaysiz!', 51),
('tip', 'tip', '답안지 작성 요령 (PBT)', 'Javob varaqasini to‘g‘ri to‘ldiring — ball yo‘qotmang! ✍️

1️⃣ Har savolga FAQAT bitta javob belgilang (●). Ikkita bo‘lsa — 0 ball
2️⃣ 듣기·읽기 — qalinroq uchi, 쓰기 — ingichka uchi (imtihonda berilgan ruchka)
3️⃣ Faqat savol kitobchasiga yozib, varaqaga ko‘chirmasangiz — ball yo‘q!
4️⃣ 수정테이프 imtihonda berilmaydi — o‘zingiz olib boring
5️⃣ 쓰기 ni tuzatish: ustidan 2 ta chiziq torting yoki lenta ishlating
6️⃣ TOPIK II da 1-darsda 2 ta varaqa — ikkalasiga ham ism va raqam yozing', 52),
('tip', 'tip', 'PBT vs IBT', 'Qaysi biri sizga mos: qog‘oz (PBT) yoki kompyuter (IBT)? 💻

📝 PBT — qog‘ozda, O‘zbekistonda yakshanba kunlari
💻 IBT — kompyuterda, shanba kunlari, tanaffussiz:
• TOPIK I: 듣기 30 + 읽기 40 = 70 daqiqa
• TOPIK II: 듣기 35 + 읽기 40 + 쓰기 50 = 125 daqiqa

📊 Natija: IBT ~3 haftada, PBT ~1.5–2 oyda chiqadi (2027 jadvali bo‘yicha).
💡 Natija tez kerak bo‘lsa (universitetga hujjat) — IBT qulay.', 53),
('tip', 'tip', '성적 유효기간', 'TOPIK natijasi haqida bilishingiz kerak bo‘lgan 3 narsa 📊

1️⃣ Natija e’lon qilingan kundan 2 YIL amal qiladi
2️⃣ Natija topik.go.kr saytida, e’lon qilingan soatda chiqadi
3️⃣ Sertifikat (성적증명서) faqat saytdan chiqariladi — pochta yoki email orqali yuborilmaydi

💡 Universitetga topshirishda TOPIK muddati o‘tmaganini tekshiring!', 54);
