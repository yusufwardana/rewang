# RewangOS UI direction

Modern local worker directory for Solo Raya households. Redesign total 28 Nov 2026
mengikuti tiga referensi: Job Finder @siren.uix (home + list/detail) dan pola
Bidyava (grid ubin, daftar baris, tab tersegmentasi — pola saja, palet tetap biru).

## Reference adaptation

Referensi 1 — Job Finder home: https://in.pinterest.com/pin/1142929211720386873/
Referensi 2 — Job Finder list + detail (layar yang sama, @siren.uix).
Referensi 3 — Bidyava (aplikasi ujian, palet kuning-oranye): yang diambil hanya
polanya — hero gradien, grid 6 ubin kategori pastel berikon, kartu horizontal,
daftar baris berikon, tab tersegmentasi. Palet kuning-oranye TIDAK dipakai.

| Elemen referensi | Adaptasi di RewangOS |
|---|---|
| Ref 1 header lokasi + avatar + lonceng | Header pill "Lokasi saya" + select kecamatan (pindah dari hero); avatar diganti saldo kredit + tombol Masuk/Akun; tanpa lonceng (tidak ada data notifikasi) |
| Ref 1 strip pengingat interview + countdown | Strip ketersediaan nyata "{n} pekerja tersedia hari ini" (dari data, tanpa angka inventaris) |
| Ref 1 search bar + ikon filter | Search pill + tombol filter di kanan yang menggulir ke filter; di bawahnya baris filter pill kategori yang bisa di-scroll horizontal |
| Ref 1 chip filter pill (aktif biru) | Chip kategori pill dari data, terikat state `category`; tab tersegmentasi Semua / Tersedia hari ini / Kontak terbuka di atas daftar (pola ref 3) |
| Ref 1 carousel kartu, satu kartu unggulan biru + kartu putih mengintip | Carousel "Direkomendasikan": kartu pertama = pekerja tersedia rating tertinggi (dihitung dari data), gradien biru; header "Lihat semua" |
| Ref 1 "Latest Post" | Seksi direktori "Pekerja terbaru" + hitungan nyata "{n} pekerja ditemukan" (pola ref 2 "212 Jobs Found") |
| Ref 1 bottom nav + tombol tengah bulat terangkat | Bottom nav HANYA di HP (≤690px): Beranda / Daftar / Cari (FAB terangkat) / Kredit / Akun; desktop tetap header |
| Ref 2 daftar kartu + tombol Apply | Kartu pekerja horizontal: avatar + nama/kategori/kecamatan/rating di kiri, tarif + status di kolom kanan, tombol "Buka kontak, 1 kredit" ala Apply di strip bawah (alur kredit sama) |
| Ref 2 detail: logo besar, chip, 3 kolom fakta, tab Description/Company, "Apply Now" | Detail pekerja: header gradien biru (nama, kategori, rating • job • pengalaman), 3 kolom fakta Layanan / Tarif per hari / Wilayah, tab tersegmentasi Tentang / Review (dari data; tidak ada data perusahaan), CTA gradien biru "Buka kontak…" (alur kredit sama) |
| Ref 3 grid 6 ubin kategori pastel berikon | Seksi "Layanan apa yang dicari?": 6 kategori terbanyak dari data, tiap ubin berisi ikon (dipetakan dari nama kategori), nama, dan jumlah pekerja nyata; klik mengatur filter kategori |
| Ref 3 kartu horizontal | Kartu paket kredit jadi scroll horizontal di HP, grid 3 kolom di desktop |
| Ref 3 daftar baris berikon + tab tersegmentasi | "Cara kerja" jadi daftar 3 baris berikon (ikon + judul + deskripsi + chevron); tab tersegmentasi dipakai di daftar dan di detail |
| Paket harga | Kartu paket kredit putih; paket unggulan ("hemat") gradien biru |

Yang sengaja TIDAK diadaptasi: tombol bookmark merah (tidak ada fitur simpan);
strip countdown interview (tidak ada datanya); warna kuning-oranye Bidyava
(palet tetap biru); foto/logo/testimoni inventaris; jam kerja di kolom fakta
(data pekerja tidak punya field jam kerja — dipakai Tarif).

## Identity — token biru

- Background `#F1F2F5`; permukaan putih `#FFFFFF`; permukaan sekunder `#EEF1F4`.
- Primer `#1279B8`, primer gelap `#0A5C90`; aksen gradien `#1279B8 → #0A5C90`.
- Teks `#111827`; teks sekunder `#5B6470` (≥4,5:1 di atas `#F1F2F5` 5,36:1 dan `#EEF1F4` 5,29:1); garis `#E5E9ED` (kartu dipisah shadow lembut, tanpa border keras).
- Ubin kategori memakai tint biru pastel (`#E3EFF8`, `#DCE9F5`, `#E8F1F8`, `#DDEAF6`, `#E6EEF6`, `#DFEDF7`) dengan teks gelap; ikon di atas putih 75% — kontras teks tetap ≥4,5:1.
- Gold `#e4bd68` hanya untuk bintang rating; badge Terverifikasi bg `#DCFCE7`, teks `#14532D`, ikon `#22C55E`; merah `#E53935` hanya ikon; tombol WhatsApp tetap hijau brand `#1F7A4D` (bukan bagian sistem primer).
- Kicker memakai primer gelap `#0A5C90` (6,37:1 di atas background); teks di atas gradien biru memakai putih penuh; badge Terverifikasi pill hijau `#DCFCE7`/`#14532D` di semua kartu (termasuk kartu unggulan biru).
- Warna status memakai token semantik di `:root` (`--success-*`, `--warning-*`, `--danger-*`, `--ok-*`, `--bad-*`, `--warn-text`, `--dark-tile`, `--dark-toast`, `--on-dark-sky`); tidak ada hex mentah untuk status di komponen.
- Favicon: SVG inline (data-URI) — kotak biru `#1279B8`, huruf R putih, aksen emas `#e4bd68`.
- DM Sans di seluruh tampilan: judul tebal rapat, isi reguler yang mudah dibaca.
- Kartu radius `1.25rem` (16–24px), chip dan tombol pill penuh, bayangan lembut, whitespace lega, satu aksi utama per layar.

## Keputusan kontras

Biru terang pin (`#2EA8E6 → #1E8FD0`) hanya dipakai sebagai aksen dekoratif: dengan teks putih kontrasnya hanya ~2,2–3,5:1, gagal 4,5:1. Semua permukaan berteks putih (tombol, chip aktif, kartu unggulan, header detail, tab tersegmentasi aktif, FAB bottom nav) memakai gradien yang digelapkan `#1279B8 → #0A5C90` (~4,6:1 ke atas). Teks sekunder di atas permukaan abu-abu memakai `#5B6470` (≥4,5:1); kicker memakai `#0A5C90`. Target sentuh minimum 44px; motion terbatas pada feedback interaksi dan menghormati `prefers-reduced-motion`.

## Composition

- Header putih pill berisi brand, pill lokasi, navigasi akun, dan saldo kredit; membungkus ke baris navigasi terpisah di HP.
- Hero ringkas: judul, deskripsi, strip ketersediaan, baris lokasi, lalu panel search putih (search pill + filter pill kategori).
- Grid ubin kategori (6 ubin) di bawah hero; carousel "Direkomendasikan" di atas grid direktori; kartu pekerja putih konsisten: foto/inisial, nama, kategori, kecamatan, rating, tarif, status ketersediaan, kontak terkunci/terbuka.
- Daftar memakai tab tersegmentasi (Semua / Tersedia hari ini / Kontak terbuka) + filter rail kategori/kecamatan di desktop; kartu daftar horizontal ala ref 2.
- Detail pekerja memakai tab Tentang / Review; paket kredit scroll horizontal di HP.
- Bottom nav hanya HP; toast naik di atas bottom nav (`bottom: 6rem` di ≤690px) dan halaman diberi `padding-bottom` agar footer tidak tertutup.
- Dashboard (buyer/worker/admin) dan halaman legal memakai token yang sama; status amber/merah dipertahankan sebagai makna semantik.
- Ikon mempertahankan maknanya: lokasi, kredit, search, status, WhatsApp. Tidak ada foto, logo, atau testimoni inventaris.

## Data and behavior

- Directory data and ratings come from Supabase.
- Credit purchase uses Midtrans sandbox; server verification grants credits. Contact unlock and claims use existing RPCs.
- Legal text and printable consent fields retain their content and print rules.
- Semua angka di UI (jumlah tersedia, jumlah ditemukan, jumlah per kategori, jumlah review) dihitung dari data Supabase; tidak ada angka inventaris.
