# RewangOS

Direktori tenaga pocokan untuk wilayah Solo Raya. Pencari pekerja dapat membandingkan profil, tarif harian, kecamatan, dan ketersediaan sebelum membuka kontak WhatsApp. Pekerja mendaftar sendiri atau didaftarkan admin; profil tampil di direktori setelah admin menyetujui.

**Situs:** [rewang-dev.vercel.app](https://rewang-dev.vercel.app/)

![Tampilan RewangOS: beranda, akun buyer, beli paket kredit, direktori, profil pekerja, dan menu akun](docs/screenshots/tampilan-6-halaman.png)

## Fitur

### Pencari pekerja (buyer)

- Cari pekerja berdasarkan nama, kategori, kecamatan, tarif, atau keahlian; saring menurut kategori, lokasi, rentang tarif harian, ketersediaan, dan rating minimum. Direktori di `/direktori` dengan pagination dan sinkron URL.
- Lihat profil pekerja di `/profil/<slug>`: tarif, pengalaman, keahlian, portofolio, rating, serta ulasan asli dari pembeli yang pernah membuka kontak.
- Masuk lewat Google atau magic link email di `/masuk`. Peran buyer permanen — buyer tidak bisa menjadi worker.
- Beli paket kredit di `/beli-kredit` melalui **Midtrans sandbox**: Satuan Rp9.900 (1 kontak), Hemat Rp29.000 (5 kontak), Usaha Rp79.000 (20 kontak). Kredit masuk setelah pembayaran dikonfirmasi.
- Buka satu kontak WhatsApp dengan satu kredit. Nomor hanya tampil bagi pembeli yang membukanya; tombol chat menyiapkan pesan awal.
- Laporkan nomor yang salah, tidak aktif, atau pekerja yang menolak dalam masa garansi 24 jam. Admin meninjau laporan dan mengembalikan kredit bila disetujui.
- Beri ulasan untuk pekerja yang kontaknya sudah dibuka — satu ulasan per pembeli per pekerja, bisa diubah.

![Tampilan direktori RewangOS di desktop](docs/screenshots/direktori-desktop.png)

### Pekerja (worker)

- Daftar sendiri di `/daftar-pekerja` lewat wizard tiga langkah: Data Diri, Pekerjaan, Verifikasi. Draf isian tersimpan di perangkat dan dipulihkan bila halaman tertutup atau layar berpindah.
- Tandatangani formulir persetujuan tampil secara online (kanvas tanda tangan); dokumen legal dibaca di dalam wizard.
- Dashboard worker di `/pekerja`: profil, status verifikasi, ketersediaan, dan pengajuan perubahan profil/jadwal untuk ditinjau admin. Jadwal mingguan tampil di profil sebagai informasi, bukan konfirmasi booking.

### Admin

- Masuk dengan akun Supabase Auth yang memiliki `app_metadata.role = "admin"`.
- Daftarkan pekerja lewat `/admin/input-pekerja` (formulir yang sama dengan pendaftaran mandiri, plus unggah formulir persetujuan yang sudah ditandatangani).
- Tinjau antrean pendaftaran, setujui atau tolak; persetujuan menampilkan pekerja di direktori.
- Kelola kategori pekerjaan di tab Kategori: tambah, ubah nama, dan nonaktifkan. Ubah nama kategori ikut mengubah pekerja di kategori itu; kategori yang masih dipakai pekerja tidak bisa dinonaktifkan.
- Kelola izin tampil, status Tersedia/Sibuk, serta penarikan listing. Tinjau laporan kontak dan klaim garansi pembeli.
- Notifikasi email ke admin dan pekerja via Resend.

### Dokumen layanan

Tersedia [Syarat Pencari Pekerja](https://rewang-dev.vercel.app/legal/syarat-pencari-pekerja), [Ketentuan Worker](https://rewang-dev.vercel.app/legal/ketentuan-worker), [Kebijakan Privasi](https://rewang-dev.vercel.app/legal/kebijakan-privasi), dan formulir persetujuan pekerja yang dapat dicetak. Checkout mencatat persetujuan pembeli terhadap versi dokumen yang aktif.

![Tampilan halaman syarat layanan](docs/screenshots/halaman-legal.png)

## Rute

| Rute | Keterangan |
| --- | --- |
| `/` | Beranda: pencarian, banner paket, kategori layanan |
| `/direktori` | Daftar pekerja dengan filter dan pagination |
| `/profil/<slug>` | Profil pekerja |
| `/masuk` | Halaman masuk (Google / magic link) |
| `/daftar-pekerja` | Pendaftaran pekerja mandiri |
| `/akun` | Dashboard buyer |
| `/pekerja` | Dashboard worker |
| `/admin` | Dashboard admin |
| `/admin/input-pekerja` | Input pekerja oleh admin |
| `/menu-akun` | Menu akun |
| `/beli-kredit` | Beli paket kredit |
| `/legal/*` | Dokumen layanan |

## Teknologi

React, TypeScript, Vite, Tailwind CSS, dan Supabase (Auth, database, Edge Functions), dengan Midtrans sandbox untuk pembayaran dan Resend untuk email. Hosting di Vercel; aplikasi dapat dipasang sebagai PWA. Desain mengikuti `DESIGN.md`.

## Menjalankan secara lokal

Proyek menggunakan React, TypeScript, Vite, Tailwind CSS, dan Supabase. Jalankan perintah berikut dari PowerShell:

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Isi `.env` dengan URL dan publishable/anon key proyek Supabase serta client key **Midtrans sandbox**. Variabel `VITE_*` tersedia di browser; jangan taruh server key atau service role key di sana. Server key Midtrans disimpan sebagai secret Supabase Edge Function.

Untuk proyek Supabase baru, terapkan migrasi di `supabase/migrations` secara berurutan, termasuk `20261203063719_worker_service_schedule.sql`, lalu siapkan fungsi sesuai [panduan pembayaran](supabase/PAYMENTS-SETUP.md), [input pekerja](supabase/WORKER-INTAKE-SETUP.md), [operasi legal](supabase/LEGAL-OPERATIONS.md), dan [dashboard & klaim](supabase/DASHBOARD-CLAIMS-SETUP.md). Perintah `npm run build` menjalankan pemeriksaan TypeScript dan membuat build produksi.

## Status integrasi

- Checkout pada kode ini memakai **Midtrans sandbox**; belum disiapkan untuk pembayaran produksi.
- Notifikasi WhatsApp kepada pekerja bersifat opsional dan memerlukan konfigurasi WhatsApp Cloud API serta template yang disetujui. Tanpa itu, klik chat tetap dapat dicatat.
- Data direktori, autentikasi, kredit, dan izin akses bergantung pada konfigurasi proyek Supabase. Repo ini tidak menyimpan `.env` maupun berkas sementara `supabase/.temp/`.
- Situs lama `rewang-os.cosmiclabs.web.id` sudah tidak aktif; situs yang berjalan adalah `rewang-dev.vercel.app`.
