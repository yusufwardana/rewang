-- DATA DUMMY DEMO — BUKAN ULASAN SUNGGUHAN.
-- Diisi atas perintah founder 29 Nov 2026 karena semua akun RewangOS saat ini
-- demo: tiap pekerja demo perlu ulasan + komentar di halaman profilnya supaya
-- fitur ulasan terlihat bekerja. Nama penulis generik Indonesia, komentar
-- realistis 1-2 kalimat, bintang 4-5 bervariasi, tanggal 19-25 Nov 2026.
-- JANGAN dipakai sebagai bukti ulasan nyata; bila pekerja asli masuk, hapus
-- baris dummy per worker itu (atau seluruh seed ini) sebelum tayang.
--
-- KEAMANAN SKEMA (diverifikasi dari migrasi pembuat tabel):
--   - public.worker_reviews dibuat di 20261114190000_rewangos_demand_payments.sql:
--     buyer_id uuid TANPA foreign key (hanya worker_id yang FK ke workers.id).
--     Jadi UUID dummy untuk buyer_id TIDAK melanggar constraint apa pun.
--   - Unique (worker_id, buyer_id) dari 20261128160000_worker_reviews_real.sql:
--     tiap pasangan worker+buyer di bawah ini unik; 10 UUID buyer dipakai
--     bergiliran antar worker (satu buyer boleh mengulas beberapa worker).
--   - id dibiarkan default gen_random_uuid(); ON CONFLICT DO NOTHING membuat
--     file ini aman dijalankan ulang.
-- SYARAT: migrasi 20261128160000 sudah diterapkan dulu (sudah, live 28 Nov
-- 22:13 WIB) supaya unique constraint-nya ada. Dijalankan via Supabase SQL
-- Editor sebagai pemilik tabel (melewati RLS; tidak ada policy insert publik).
-- FILE ONLY — belum diterapkan ke database live.

insert into public.worker_reviews (worker_id, buyer_id, author_name, author_area, review_text, stars, created_at)
values
  (1, 'd3a00001-0000-4000-8000-000000000001', 'Sari Wulandari', 'Jebres', 5, 'Hajatan kami lancar, masakan habis dan banyak tamu yang memuji. Timnya sigap dari pagi sampai beres-beres.', '2026-11-24 10:00:00+07'),
  (1, 'd3a00002-0000-4000-8000-000000000002', 'Doni Prasetyo', 'Pasar Kliwon', 5, 'Masakannya enak, porsi cukup untuk 300 tamu. Koordinasi regu rapi, tidak ada yang keteteran.', '2026-11-22 09:30:00+07'),
  (1, 'd3a00003-0000-4000-8000-000000000003', 'Ratna Dewi', 'Laweyan', 4, 'Pelayanan bagus dan tepat waktu. Ada satu menu yang agak asin, tapi langsung diganti.', '2026-11-20 14:00:00+07'),
  (2, 'd3a00004-0000-4000-8000-000000000004', 'Budi Santoso', 'Kartasura', 5, 'Kerja cepat dan rapi, angkut material seharian tanpa banyak istirahat. Harga sesuai kesepakatan.', '2026-11-25 08:00:00+07'),
  (2, 'd3a00005-0000-4000-8000-000000000005', 'Agus Wijaya', 'Grogol', 4, 'Tenaganya kuat, komunikatif. Datang agak telat 30 menit, tapi kerja sampai selesai.', '2026-11-21 11:00:00+07'),
  (3, 'd3a00006-0000-4000-8000-000000000006', 'Maya Kusuma', 'Sukoharjo', 5, 'Rumah bersih dan rapi setiap hari. Masakannya juga enak, anak-anak suka.', '2026-11-23 15:00:00+07'),
  (3, 'd3a00007-0000-4000-8000-000000000007', 'Fitri Handayani', 'Banjarsari', 5, 'Sangat telaten dan jujur. Sudah tiga bulan bantu di rumah, tidak pernah ada masalah.', '2026-11-19 10:30:00+07'),
  (4, 'd3a00008-0000-4000-8000-000000000008', 'Joko Susilo', 'Klaten Tengah', 4, 'Pasang bata dan plester rapi. Harganya wajar, cuma perlu diingatkan soal jadwal.', '2026-11-22 13:00:00+07'),
  (4, 'd3a00009-0000-4000-8000-000000000009', 'Rina Marlina', 'Kartasura', 5, 'Renovasi dapur selesai tepat waktu. Finishing halus, tidak ada retak setelah sebulan.', '2026-11-18 09:00:00+07'),
  (5, 'd3a00010-0000-4000-8000-000000000010', 'Dewi Lestari', 'Laweyan', 5, 'Bersih-bersih teliti sampai sudut-sudut. Setrika rapi, baju tidak kusut.', '2026-11-24 16:00:00+07'),
  (5, 'd3a00001-0000-4000-8000-000000000001', 'Sari Wulandari', 'Jebres', 4, 'Baik dan sopan. Cuci piring banyak juga dikerjakan tanpa mengeluh.', '2026-11-20 12:00:00+07'),
  (6, 'd3a00002-0000-4000-8000-000000000002', 'Doni Prasetyo', 'Pasar Kliwon', 5, 'Renovasi kamar mandi hasilnya bagus, keramik terpasang rapi tanpa nat belepotan.', '2026-11-25 10:00:00+07'),
  (6, 'd3a00003-0000-4000-8000-000000000003', 'Ratna Dewi', 'Laweyan', 5, 'Diskusi material dulu sebelum kerja, jadi tidak ada biaya mendadak. Sangat direkomendasikan.', '2026-11-23 08:30:00+07'),
  (6, 'd3a00004-0000-4000-8000-000000000004', 'Budi Santoso', 'Kartasura', 4, 'Kerja rapi dan bersih setelah selesai. Satu hari molor karena hujan, tapi dikabari dulu.', '2026-11-21 14:30:00+07'),
  (7, 'd3a00005-0000-4000-8000-000000000005', 'Agus Wijaya', 'Grogol', 5, 'Nyopir halus dan hafal jalan Solo. Mobil bersih, sampai tujuan tepat waktu.', '2026-11-24 09:00:00+07'),
  (7, 'd3a00006-0000-4000-8000-000000000006', 'Maya Kusuma', 'Sukoharjo', 4, 'Sopan dan membantu angkat barang. Sekali salah jalur, tapi cepat cari jalan lain.', '2026-11-20 17:00:00+07'),
  (8, 'd3a00007-0000-4000-8000-000000000007', 'Fitri Handayani', 'Banjarsari', 5, 'Tanaman dirapikan semua, rumput dipotong rapi. Alat dibawa sendiri, praktis.', '2026-11-23 11:00:00+07'),
  (8, 'd3a00008-0000-4000-8000-000000000008', 'Joko Susilo', 'Klaten Tengah', 5, 'Pangkas pohon besar tanpa merusak tanaman lain. Kerja cepat, halaman langsung rapi.', '2026-11-19 15:30:00+07'),
  (9, 'd3a00009-0000-4000-8000-000000000009', 'Rina Marlina', 'Kartasura', 5, 'Hajatan 200 porsi beres tanpa ribet. Rasa masakan konsisten dari awal sampai akhir.', '2026-11-25 12:00:00+07'),
  (9, 'd3a00010-0000-4000-8000-000000000010', 'Dewi Lestari', 'Laweyan', 5, 'Timnya kompak dan bersih. Prasmanan tertata cantik, tamu banyak yang tanya.', '2026-11-22 10:30:00+07'),
  (9, 'd3a00001-0000-4000-8000-000000000001', 'Sari Wulandari', 'Jebres', 4, 'Masakan enak dan porsi pas. Sempat kehabisan satu lauk di akhir acara, tapi cepat diatasi.', '2026-11-20 13:00:00+07'),
  (10, 'd3a00002-0000-4000-8000-000000000002', 'Doni Prasetyo', 'Pasar Kliwon', 5, 'Anak saya langsung akrab. Telaten, sabar, dan selalu lapor perkembangan anak.', '2026-11-24 08:30:00+07'),
  (10, 'd3a00003-0000-4000-8000-000000000003', 'Ratna Dewi', 'Laweyan', 4, 'Perhatian dan tepat waktu. Sekali minta izin pulang cepat, tapi sudah diganti harinya.', '2026-11-21 16:00:00+07'),
  (11, 'd3a00004-0000-4000-8000-000000000004', 'Budi Santoso', 'Kartasura', 5, 'Bayi dirawat dengan lembut dan bersih. Saya tenang ninggalin anak seharian.', '2026-11-23 09:30:00+07'),
  (11, 'd3a00005-0000-4000-8000-000000000005', 'Agus Wijaya', 'Grogol', 5, 'Pengalaman, tahu cara menenangkan bayi rewel. Makanan anak disiapkan tepat waktu.', '2026-11-19 11:30:00+07'),
  (12, 'd3a00006-0000-4000-8000-000000000006', 'Maya Kusuma', 'Sukoharjo', 5, 'Perjalanan luar kota aman dan nyaman. Istirahat cukup, tidak ngebut.', '2026-11-25 07:30:00+07'),
  (12, 'd3a00007-0000-4000-8000-000000000007', 'Fitri Handayani', 'Banjarsari', 4, 'Mobil terawat, AC dingin. Sempat macet di tol tapi dikabari dan dicarikan rute lain.', '2026-11-22 15:00:00+07'),
  (12, 'd3a00008-0000-4000-8000-000000000008', 'Joko Susilo', 'Klaten Tengah', 5, 'Sopir andalan keluarga kami. Selalu tepat waktu dan hafal alamat pelanggan.', '2026-11-20 08:00:00+07')
on conflict (worker_id, buyer_id) do nothing;
