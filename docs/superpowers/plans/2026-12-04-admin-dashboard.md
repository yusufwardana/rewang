# Plan: Dashboard Admin RewangOS

Status: Draft untuk review — 4 Desember 2026.
Tujuan: satu tempat kerja harian admin untuk mengurus pendaftaran, pekerja, transaksi, klaim, dan melihat kesehatan platform — tanpa membuka Supabase.

## 1. Kondisi saat ini (audit 4 Des 2026, head `fa8c17a`)

Dashboard admin ada di `/admin` (`RoleDashboards.tsx`, `AdminDashboard` / `AdminAccount`), memakai `DashboardShell` yang sama dengan buyer/worker (shell 480px, sidebar desktop, nav bawah mobile). Menu saat ini 5 item:

| Menu | Isi sekarang |
|---|---|
| Ringkasan | 4 KPI (Penjualan lunas, Order menunggu, Klaim menunggu, Listing aktif) + Order terbaru + Klaim yang menunggu + Notifikasi |
| Transaksi | Daftar order (order, email pembeli, paket, jumlah, status, waktu) + pagination kursor |
| Klaim garansi | Antrean klaim (setujui + kembalikan kredit / tolak) + riwayat |
| Pekerja | Antrean verifikasi pendaftaran + permintaan perubahan profil + daftar listing (toggle Tersedia/Sibuk, lihat email akun tertaut) + persetujuan massal (consent) |
| Kategori | Tambah / ubah nama / nonaktifkan kategori pekerjaan |

Yang sudah jalan dan tidak perlu diutak-atik: antrean pendaftaran (approve → `is_verified`), tinjau perubahan profil, klaim garansi (refund kredit), kelola kategori, toggle ketersediaan, dan input pekerja baru (`/admin/input-pekerja`).

## 2. Pekerjaan admin sehari-hari

Dari fitur yang ada, pekerjaan admin adalah:

1. Verifikasi pendaftaran pekerja baru (approve/tolak).
2. Menyetujui / menolak perubahan profil pekerja.
3. Meninjau klaim garansi (nomor tidak aktif / pekerja menolak) dan mengembalikan kredit bila disetujui.
4. Memantau transaksi (order lunas vs menunggu vs gagal).
5. Mengelola kategori pekerjaan.
6. Menjawab pertanyaan pembeli ("saya sudah bayar tapi kredit belum masuk", "kredit saya hilang") — **saat ini tidak ada alatnya** (lihat kesenjangan 1).

## 3. Kesenjangan (diurutkan dampak)

1. **Tidak ada pencarian pembeli.** Admin hanya melihat email pembeli di daftar transaksi. Tidak bisa mencari satu pembeli untuk melihat saldo kredit, riwayat order, dan kontak yang dibuka. Ini alat utama untuk menjawab komplain pembayaran/kredit.
2. **Tidak ada moderasi ulasan.** Kebijakan hapus ulasan sudah ada di database, tapi tidak ada tombol di dashboard untuk menghapus / menyembunyikan ulasan yang menyinggung atau spam.
3. **Daftar pekerja tanpa cari/filter.** Daftar listing hanya nama + kategori + status. Dengan 15 pekerja masih cukup; begitu direktori tumbuh, admin sulit mencari satu pekerja atau memfilter per kategori/status.
4. **Tidak ada tren/analitik.** Ringkasan hanya angka saat ini (4 KPI). Tidak ada tren pendapatan, tren kontak dibuka, pekerja/kategori terpopuler per periode — jadi keputusan (mis. kategori mana yang didorong) tidak berbasis data.
5. **Harga paket tidak bisa diubah dari dashboard.** Harga Satuan/Hemat/Usaha ada di tabel `credit_packages`; mengubahnya harus lewat SQL. (Risiko: salah ubah harga berdampak ke semua pembelian.)
6. **Notifikasi menumpuk belum dibaca.** Daftar notifikasi ada, tapi tidak ada "tandai semua dibaca" dan semuanya berstatus Baru. Rendah prioritas — hanya kerapian.
7. **Admin tidak bisa mengedit profil pekerja langsung.** Perubahan profil harus lewat pengajuan pekerja lalu disetujui admin. Ini disengaja (pekerja pemilik datanya) — diubah hanya bila founder memutuskan lain.

## 4. Rencana fase

### Fase 1 — Alat operasional harian (didahulukan)

- **Pencarian pembeli.** Menu atau kotak cari di Transaksi: ketik email/nama → tampil saldo kredit, riwayat order, dan kontak yang dibuka pembeli itu. Perlu satu RPC baru (baca `buyers` + `credit_ledger` + `purchases` + `unlocked_contacts`, admin saja).
- **Moderasi ulasan.** Di daftar ulasan (atau di profil pekerja versi admin): tombol hapus ulasan + konfirmasi. Perlu satu RPC baru (`admin_delete_review`) yang memakai kebijakan hapus yang sudah ada. Ulasan yang dihapus tidak tampil di direktori/profil.
- **Cari/filter daftar pekerja.** Kotak cari nama + filter kategori + filter status (aktif/disembunyikan, tersedia/sibuk) di tab Pekerja. Tanpa RPC baru (filter di client dari data yang sudah dimuat).

### Fase 2 — Analitik ringan

- **Tren di Ringkasan.** Tambah 2 kartu tren sederhana (tanpa grafik berat): pendapatan lunas 30 hari terakhir per minggu, dan kontak dibuka 30 hari terakhir per minggu — angka + perubahan vs periode sebelumnya. Perlu satu RPC baru (agregasi `purchases` lunas + `unlocked_contacts` per minggu, admin saja).
- **Pekerja & kategori terpopuler.** Daftar 5 pekerja dengan kontak dibuka terbanyak (30 hari) dan 5 kategori terbanyak, di Ringkasan. Memakai data yang sudah ada (`contact_opens`, `workers_directory`); tanpa RPC baru bila dihitung di client dari ringkasan yang sudah dimuat.

### Fase 3 — Pengaturan (hanya bila founder minta)

- **Ubah harga paket.** Form edit harga Satuan/Hemat/Usaha di dashboard (dengan konfirmasi + catatan perubahan). Perlu satu RPC baru (`admin_update_credit_package`) + validasi harga > 0. **Risiko tinggi** (salah harga berdampak ke pembelian) — jadi fase terakhir dan butuh persetujuan eksplisit per perubahan.
- **Tandai semua notifikasi dibaca.** Tombol satu klik di panel Notifikasi. Tanpa RPC baru (memakai yang sudah ada per item, dipanggil berulang).

## 5. Bukan tujuan

- Bukan CRM lengkap (tidak ada catatan percakapan, tag, atau pipeline pembeli).
- Bukan laporan keuangan/akuntansi (tidak ada faktur, pajak, atau rekonsiliasi bank).
- Bukan multi-admin / peran admin bertingkat (saat ini hanya satu admin; peran admin tetap `app_metadata.role = 'admin'`).
- Tidak mengubah alur yang sudah jalan (pendaftaran, klaim, kategori, Midtrans).

## 6. Keputusan yang ditunggu founder

1. **Urutan fase:** kerjakan Fase 1 dulu (pencarian pembeli + moderasi ulasan + cari pekerja), atau ada yang lebih mendesak?
2. **Kredit manual:** bolehkah admin menambah/mengurangi saldo kredit pembeli secara manual (mis. ganti rugi di luar klaim)? Bila ya, masuk Fase 1 sebagai aksi di pencarian pembeli (dengan catatan alasan + jejak di `credit_ledger`). Bila tidak, komplain kredit tetap lewat klaim garansi.
3. **Edit profil pekerja langsung oleh admin:** tetap lewat pengajuan pekerja (status saat ini), atau admin boleh mengedit langsung (nama, tarif, kategori, kecamatan) tanpa pengajuan?
4. **Harga paket:** apakah admin boleh mengubah harga dari dashboard (Fase 3), atau harga tetap hanya diubah founder lewat database?

## 7. Catatan teknis

- Tetap di `RoleDashboards.tsx` + `DashboardShell` (jangan buat shell baru); tambah menu hanya bila perlu (pencarian pembeli bisa jadi kotak cari di Transaksi, bukan menu baru).
- RPC baru semuanya `SECURITY DEFINER` + `assert_admin()` di awal, mengikuti pola RPC admin yang sudah ada (`admin_list_*`, `admin_review_*`).
- Tidak ada tabel baru untuk Fase 1–2 (memakai `buyers`, `credit_ledger`, `purchases`, `unlocked_contacts`, `worker_reviews`, `workers_directory`, `wilayah`).
- Pengujian: sebagai admin di HP — cari pembeli, hapus satu ulasan tes, filter pekerja, dan cek tren Ringkasan; verifikasi angka melawan SQL Editor.
