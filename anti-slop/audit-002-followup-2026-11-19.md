# Follow-up Audit 002: perbaikan 1–4

Status: selesai. Perbaikan diterapkan ke App.tsx dan index.css; aset turunan ditambahkan ke public.

1. Kontras: label kategori/kecamatan dialog memakai teks putih pada hijau #087a48. Kontras teoritis sekitar 5,4:1, melewati 4,5:1. Axe 4.12.1 pada dialog: 0 pelanggaran; audit masih menandai beberapa kontras gradien sebagai incomplete, jadi hanya label solid ini dianggap terverifikasi.
2. Target sentuh: tombol detail memakai min-h-11. get box pada viewport 390 px mengukur tinggi aktual 44,8 px.
3. Hierarki mobile: hero dan pendopo berbagi baris; tinggi gambar turun 250 ke 210 px dan panel pencarian naik. Pada 390x844, input mulai y=489,6 px dan tombol Cari Pekerja y=562 px (tinggi 56 px), bukan y=751,6 dan y=824 px.
4. Media: desktop memilih WebP 800x800 sebesar 107.086 byte; mobile 480x480 sebesar 39.418 byte. PNG 1.916.438 byte tetap sebagai fallback. Penghematan varian yang dikirim sekitar 94,4% desktop dan 97,9% mobile dibanding PNG. Atribut fetchPriority high dan dimensi intrinsik tetap ada.

Validasi: npm run build lulus; git diff --check lulus; axe melaporkan 0 violations pada keadaan yang diuji. Build masih mengeluarkan peringatan bundel JS utama 514,41 kB. Belum mengukur LCP/CLS/INP.
