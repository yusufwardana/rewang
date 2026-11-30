# PRD: Penguatan Direktori dan Dashboard Pekerja

**Produk:** RewangOS
**Status:** Draft untuk review
**Tanggal:** 30 November 2026
**Pemilik:** Tim RewangOS

## Ringkasan

RewangOS adalah direktori tenaga pocokan untuk Solo Raya. Produk membantu pencari jasa menemukan pekerja, membandingkan informasi profil, lalu menghubungi pekerja melalui WhatsApp. RewangOS tidak menjadi perantara pemesanan, konfirmasi jadwal, negosiasi, maupun pelaksanaan pekerjaan. Jadwal layanan di profil hanya menjadi informasi yang dikelola pekerja. Kesepakatan layanan berlangsung langsung antara pembeli dan pekerja.

PRD ini memprioritaskan poin 3–6 yang disetujui: profil pekerja yang meyakinkan, pencarian yang lebih tajam, dashboard pekerja untuk mengelola profil/tarif/jadwal/status Tersedia-Sibuk, serta kepercayaan dan keamanan. Pembukaan kontak tetap mengikuti mekanisme kredit saat ini.

## Konteks produk saat ini

- Direktori menampilkan profil pekerja, kategori, tarif, wilayah, ketersediaan, keahlian, portofolio, rating, dan ulasan jika tersedia.
- Pencari dapat mencari nama/kategori dan memfilter kategori, kecamatan, serta ketersediaan.
- Kontak WhatsApp dibuka dengan kredit; aplikasi menyiapkan tautan/pesan WhatsApp.
- Dashboard pekerja sudah memiliki pengaturan profil melalui pengajuan perubahan, sedangkan README saat ini menyebut pengelolaan status listing dan Open Job/Busy oleh admin.
- Karena itu, fitur baru utama pada area dashboard adalah memberi pekerja kontrol mandiri untuk status tersedia/sibuk, dengan aturan listing dan verifikasi tetap berlaku.

## Masalah

1. Pencari membutuhkan informasi yang cukup untuk memilih pekerja yang tepat sebelum memakai kredit untuk membuka kontak.
2. Status ketersediaan dapat cepat berubah; pekerja perlu cara langsung untuk memperbaruinya.
3. Kedua pihak memerlukan penanda kepercayaan dan jalur pelaporan jika informasi atau kontak bermasalah.

## Tujuan

- Membantu pencari menemukan pekerja sesuai pekerjaan, lokasi, tarif, dan ketersediaan.
- Membantu pekerja menjaga informasi profil dan status ketersediaannya tetap mutakhir.
- Membuat identitas, ulasan, serta penanganan masalah kontak lebih jelas.
- Menjaga RewangOS sebagai direktori dan penghubung ke WhatsApp, bukan pengelola pekerjaan.

## Bukan tujuan

- Membuat pesanan atau booking di dalam aplikasi.
- Mengelola tahapan pekerjaan, jadwal yang dikonfirmasi, negosiasi harga, atau komunikasi setelah WhatsApp dibuka.
- Menjamin pekerja menerima pekerjaan atau tersedia pada waktu tertentu.
- Memproses pembayaran jasa, escrow, komisi, atau pengembalian pembayaran jasa.

## Pengguna

- **Pencari jasa:** ingin membandingkan pekerja lalu menghubungi kandidat secara langsung.
- **Pekerja:** ingin mengelola status ketersediaan dan menjaga profil tetap akurat.
- **Admin:** memverifikasi pekerja, mengelola listing, dan meninjau laporan terkait profil/kontak.

## Fitur yang disetujui dari rekomendasi awal

### 3. Profil pekerja yang meyakinkan

- Profil menampilkan area layanan, tarif beserta satuannya, ketersediaan, ulasan, dan foto hasil kerja, serta kategori dan keahlian yang relevan.
- Informasi yang belum diisi tidak ditampilkan sebagai fakta atau nilai bawaan yang menyesatkan.
- CTA WhatsApp menjelaskan bahwa pengguna akan menghubungi pekerja secara langsung.
- Tarif merupakan informasi dari profil pekerja; tarif akhir dikonfirmasi langsung antara kedua pihak.

### 4. Pencarian yang lebih tajam

- Pencarian mendukung nama, kategori, keahlian, dan wilayah yang relevan.
- Filter mencakup kategori, lokasi, kisaran harga, rating, dan ketersediaan.
- Filter kisaran harga hanya aktif jika nilai tarif dan satuannya dapat dibandingkan secara konsisten.
- Filter rating hanya menggunakan ulasan yang memenuhi aturan kelayakan dan tidak mencampur data demonstrasi dengan ulasan nyata.
- Pengguna dapat menghapus filter dengan mudah; hasil kosong menjelaskan cara memperluas pencarian.
- Urutan hasil memberi pekerja tersedia prioritas, tanpa menyembunyikan pekerja sibuk yang cocok kecuali pengguna memilih filter tersedia saja.

### 5. Dashboard pekerja

- Pekerja yang akunnya tertaut dapat mengelola profil, tarif, jadwal layanan, dan setting status **Tersedia/Sibuk** dari dashboard.
- Perubahan profil dan tarif mengikuti aturan verifikasi atau moderasi yang berlaku; perubahan status Tersedia/Sibuk tersimpan di server dan tercermin di direktori setelah data dimuat ulang.
- Jadwal adalah informasi jam/hari layanan yang ditetapkan pekerja, bukan slot booking atau konfirmasi pekerjaan.
- Tampilkan nilai saat ini, waktu pembaruan terakhir, konfirmasi keberhasilan, dan pesan saat penyimpanan gagal.
- Status ketersediaan berbeda dari status listing: pekerja sibuk tetap dapat tampil di direktori, sedangkan listing yang dinonaktifkan tetap tidak tampil.
- Admin tetap berwenang mengelola verifikasi dan visibilitas listing. Aturan hak admin/pekerja harus konsisten dengan RPC serta RLS yang diterapkan.
- UI tidak menyiratkan bahwa status Tersedia adalah konfirmasi menerima pekerjaan.

### 6. Kepercayaan dan keamanan

- Tampilkan status verifikasi secara jelas dan hanya berdasarkan data verifikasi yang benar.
- Ulasan dapat dikirim setelah pengguna menyatakan pekerjaan yang disepakati langsung dengan pekerja telah selesai. Karena RewangOS tidak mengelola pekerjaan, status selesai merupakan pernyataan pengguna dan bukan verifikasi independen.
- Ulasan harus memiliki sumber dan aturan kelayakan yang jelas; tandai data demonstrasi dengan benar atau jangan tampilkan sebagai ulasan nyata.
- Sediakan kanal pelaporan untuk masalah profil dan kontak; jelaskan batas waktu serta hasil yang mungkin, termasuk pengembalian kredit jika klaim kontak disetujui.
- Nomor WhatsApp hanya ditampilkan kepada pengguna yang berhak membukanya sesuai aturan kredit.
- Batasi data privat pekerja dan pembeli ke pihak berwenang melalui RLS dan fungsi server; jangan mengandalkan penyembunyian elemen UI.

## Alur pengguna

### Pencari jasa

1. Mencari atau memfilter pekerja.
2. Membuka profil dan membandingkan tarif, area layanan, foto hasil kerja, ulasan, rating, dan ketersediaan.
3. Membuka kontak sesuai mekanisme kredit yang berlaku.
4. Melanjutkan pertanyaan dan kesepakatan layanan langsung dengan pekerja di WhatsApp.
5. Jika kontak bermasalah, mengirim laporan melalui fitur klaim yang tersedia.

### Pekerja

1. Masuk ke dashboard pekerja.
2. Mengelola profil, tarif, dan jadwal layanan sesuai aturan perubahan data.
3. Mengatur status Tersedia/Sibuk sesuai keadaan aktual.
4. Menindaklanjuti calon pelanggan secara langsung melalui WhatsApp; penerimaan atau penolakan pekerjaan terjadi di luar RewangOS.

## Persyaratan fungsional

- Hanya akun pekerja yang terhubung dengan profil yang tepat yang dapat mengubah ketersediaannya sendiri.
- Perubahan status divalidasi server-side dan tidak dapat mengaktifkan kembali listing yang disembunyikan atau belum disetujui.
- Pekerja dapat mengelola profil, tarif, dan jadwal layanan dari dashboard dengan validasi serta moderasi yang jelas.
- Pencari dapat mengidentifikasi dengan jelas status Tersedia, Sibuk, atau tidak diketahui.
- Filter kategori, lokasi, kisaran harga, rating, dan ketersediaan dapat digunakan bersama dan dihapus dengan mudah.
- Filter ketersediaan dan urutan hasil harus menggunakan satu definisi status yang sama dengan dashboard.
- Tarif perlu memiliki satuan/konteks konsisten sebelum rentang tarif digunakan untuk filter.
- Ulasan pascakerja hanya menerima pengulas yang menyatakan pekerjaan telah selesai; UI harus menjelaskan bahwa penyelesaian tidak diverifikasi RewangOS.
- Informasi profil dan hasil pencarian menyediakan keadaan memuat, kosong, dan gagal yang dapat dipulihkan.
- Aksi membuka kontak menjelaskan pemakaian kredit sebelum pengguna mengonfirmasi bila diperlukan oleh alur yang ada.
- Status klaim dan saldo kredit mengikuti hasil server; tampilan browser tidak menjadi sumber kebenaran transaksi.

## Kebutuhan data dan aturan

- Gunakan `workers.is_available` untuk ketersediaan dan `workers.listing_active`/`registration_status` untuk kelayakan tampil sesuai skema aktual.
- Simpan waktu perubahan status ketersediaan agar dashboard dapat menunjukkan pembaruan terakhir.
- Gunakan kategori dan wilayah terstruktur dari sumber data yang sama untuk filter dan profil.
- Tarif perlu menyimpan nilai dan satuan dengan konsisten sebelum filter rentang harga dirilis.
- Jadwal pekerja menyimpan zona waktu `Asia/Jakarta` dan ditampilkan sebagai jam/hari layanan, bukan booking.
- Ulasan pascakerja harus merujuk pada pembukaan kontak dan pernyataan penyelesaian dari pengulas; tampilkan sebagai laporan pengguna, bukan verifikasi platform.
- Jangan membuat entitas booking atau status pekerjaan untuk cakupan produk ini.

## Kebutuhan antarmuka dan aksesibilitas

- Dashboard status dapat digunakan dengan sentuhan dan keyboard; status tidak dibedakan dengan warna saja.
- Tombol perubahan status menunjukkan tindakan berikutnya dengan jelas, misalnya **Jadikan Sibuk** saat status Tersedia.
- Perubahan memiliki keadaan memuat, berhasil, dan gagal; cegah klik berulang selama penyimpanan.
- Filter dapat digunakan di ponsel tanpa menyebabkan halaman melebar atau kontrol sulit dijangkau.
- Ulasan, tarif, status verifikasi, dan status ketersediaan memiliki label teks yang jelas.

## Metrik keberhasilan

- Persentase profil yang memenuhi data minimum: kategori, wilayah, deskripsi, tarif/satuan, dan kontak.
- Tingkat penggunaan filter dan persentase pencarian yang menghasilkan profil dibuka.
- Tingkat konversi dari profil ke kontak dibuka, dipantau tanpa menganggapnya sebagai transaksi jasa.
- Kelengkapan foto hasil kerja, jadwal, tarif/satuan, dan area layanan pada profil pekerja.
- Penggunaan filter rating dan kisaran harga serta tingkat pencarian tanpa hasil.
- Persentase pekerja tertaut yang memperbarui ketersediaan dalam 30 hari.
- Jumlah klaim kontak, rasio klaim yang disetujui, dan waktu penyelesaian klaim.
- Tingkat kegagalan pembaruan status dan filter.

Tetapkan target numerik setelah baseline analitik tersedia.

## Kriteria penerimaan

1. Pencari dapat memfilter kategori, lokasi, kisaran harga, rating, dan ketersediaan berdasarkan data yang valid.
2. Kartu dan detail menunjukkan area layanan, tarif, ketersediaan, ulasan, dan foto hasil kerja tanpa menampilkan data kosong seolah-olah nyata.
3. Status ketersediaan terlihat di daftar dan detail pekerja.
4. Pekerja tertaut dapat mengelola profil, tarif, jadwal layanan, dan setting Tersedia/Sibuk dari dashboard sesuai aturan verifikasi.
5. Pekerja tidak dapat mengubah status atau profil pekerja lain.
6. Listing yang dinonaktifkan atau belum disetujui tidak muncul hanya karena pekerja mengubah status ketersediaan.
7. Perubahan status yang gagal menampilkan pesan yang jelas dan status lama tetap akurat.
8. Pembukaan kontak tetap melalui WhatsApp dan mekanisme kredit yang ada.
9. Ulasan pascakerja dan pelaporan profil/kontak mengikuti syarat kelayakan yang jelas; laporan dapat ditinjau admin.
10. Tidak ada alur booking, progres kerja, atau pembayaran jasa yang dibuat di RewangOS.

## Tahapan pengerjaan

1. **Audit aturan dan data:** pastikan tipe akun pekerja, tautan akun-profil, skema status, RPC, RLS, tarif, jadwal, kategori, dan wilayah.
2. **Dashboard pekerja:** dukung pengelolaan profil, tarif, jadwal layanan, dan status Tersedia/Sibuk dengan validasi, moderasi, serta keadaan gagal yang jelas.
3. **Direktori dan pencarian:** selaraskan filter kategori, lokasi, kisaran harga, rating, dan ketersediaan.
4. **Profil dan trust:** lengkapi foto hasil kerja, verifikasi, ulasan pascakerja, serta pelaporan profil/kontak.
5. **QA/pilot:** uji hak akses pembeli/pekerja/admin, perangkat ponsel, filter, pembukaan kontak, klaim, dan perubahan status.
6. **Evaluasi:** ukur metrik penggunaan dan klaim, lalu tentukan perbaikan berikutnya.

## Asumsi

- RewangOS hanya mempertemukan pencari dan pekerja melalui informasi profil serta kontak WhatsApp.
- Status Tersedia/Sibuk adalah sinyal informasi, bukan janji layanan atau ketersediaan slot.
- Poin 3–6 dari rekomendasi awal diterima: profil pekerja, pencarian/filter, dashboard pekerja (termasuk pengaturan Tersedia/Sibuk), serta kepercayaan dan keamanan.
- Fitur daftar/riwayat order kredit dan klaim yang sudah ada merujuk pada layanan RewangOS sendiri, bukan pemesanan jasa.
