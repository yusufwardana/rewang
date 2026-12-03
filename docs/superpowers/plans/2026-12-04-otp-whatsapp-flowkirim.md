# Rencana: Login OTP WhatsApp (FlowKirim) + Google

**Produk:** RewangOS
**Status:** Rencana — pendekatan disetujui founder 4 Des 2026
**Tanggal:** 4 Desember 2026

## Keputusan

1. OTP WhatsApp = cara utama daftar/masuk untuk semua user (buyer, worker).
2. Google OAuth = opsi kedua.
3. Admin tetap pakai cara sekarang (Google + magic link email).
4. Magic link email dihapus untuk user biasa.
5. User existing tetap bisa masuk dengan Google atau WA.
6. Provider OTP: mulai dengan FlowKirim (gratis). Verifikasi OTP dibangun di
   belakang satu antarmuka (provider abstraction) supaya bisa ganti ke Twilio
   tanpa ubah alur login.

## Konteks & temuan

- **FlowKirim** (flowkirim.com/otp-whatsapp-gratis): tier Free Rp 0, tanpa kartu
  kredit. REST API sederhana. Kita yang generate kode OTP + masa berlakunya;
  FlowKirim hanya mengirim pesan WA. Gateway **tidak resmi** (bukan Meta Cloud
  API) — risiko blokir nomor pengirim. Tier gratis kemungkinan ada
  watermark/batas volume (paket berbayar mulai Rp35rb/bulan).
- **Twilio Verify** (dibandingkan 4 Des 2026): resmi (Meta BSP), mengurus
  seluruh lifecycle OTP (generate, kirim, verifikasi, rate limit, anti-fraud)
  + fallback SMS. Tapi ~$0,074 (sekitar Rp1.200) per verifikasi sukses ke
  nomor Indonesia, butuh akun berbayar + kartu — tidak cocok dengan batasan
  budget $0 dan tanpa kartu. Jalur upgrade di masa depan, bukan sekarang.
- **Supabase Auth tidak punya opsi WhatsApp bawaan.** Alur "nomor
  terverifikasi menjadi sesi Supabase" harus custom via Edge Function, baik
  untuk FlowKirim maupun Twilio. Twilio hanya menghemat bagian
  generate/verifikasi OTP, bukan integrasi sesinya.

## Desain

### Antarmuka provider OTP

- Satu modul di Edge Function: `sendOtp(phone, code)` dan
  `verifyOtp(phone, code)`. Alur login tidak memanggil provider langsung.
- Implementasi FlowKirim sekarang; Twilio nanti (Verify API: create
  verification dengan `Channel=whatsapp`, lalu check verification).
- FlowKirim: `POST https://scan.flowkirim.com/api/whatsapp/messages/text`,
  header `Authorization: Bearer <token>`, body
  `{ session_id, to, message }`. Token + session_id disimpan di Supabase
  secrets (`FLOWKIRIM_API_TOKEN`, `FLOWKIRIM_SESSION_ID`), bukan di repo.

### Tabel OTP

- Tabel `public.otp_codes`: `phone` (text), `code_hash` (text),
  `expires_at` (timestamptz, 5 menit), `attempts` (int),
  `used_at` (timestamptz null), `created_at`.
- Kode 6 digit, disimpan sebagai hash SHA-256, maks 5 percobaan,
  maks 3 pengiriman per jam per nomor (rate limit).
- RLS: tidak ada akses langsung dari client; hanya service_role /
  Edge Function.

### Edge Function

- `request-otp`: terima nomor WA (normalisasi ke format 62...), cek rate
  limit, generate kode, simpan hash, kirim via provider.
- `verify-otp`: terima nomor + kode, cek hash/expiry/attempts, tandai used.
  Bila cocok, lanjut ke pembuatan sesi (di bawah).
- Keduanya: validasi input, rate limit, dan pencatatan percobaan.

### Sesi Supabase setelah OTP terverifikasi

- Identitas akun berasal dari nomor WA. Pendekatan yang diusulkan: email
  turunan dari nomor (mis. `62xxx@wa.rewang.id`) sebagai identitas Supabase
  Auth. Edge Function (service_role) membuat user bila belum ada, lalu
  menghasilkan sesi lewat Admin API (`generateLink` magiclink, lalu client
  `verifyOtp` dengan token hash). Skema email-based yang ada (trigger buyers,
  penautan worker_accounts lewat email) tetap jalan tanpa perubahan.
- Detail mekanisme ini diputuskan saat pembangunan; yang dijaga: tidak ada
  perubahan skema auth yang ada, dan peran permanen tetap berlaku.

### Alur pengguna

- Buyer/worker baru: masukkan nomor WA, terima OTP, masukkan kode, bila akun
  baru pilih peran, lalu terdaftar dan masuk.
- Buyer/worker lama: masukkan nomor WA, OTP, masuk (bila nomor sudah tertaut);
  atau masuk via Google seperti biasa.
- Google: tombol Google tetap di `/masuk`; setelah login Google, akun baru
  memilih peran seperti sekarang.
- Admin: `/masuk?admin=1` tetap seperti sekarang (Google + magic link).

### LoginPage

- Form nomor WA + OTP menggantikan form magic link untuk user biasa.
- Tombol Google tetap.
- Magic link dihapus dari jalur user; dipertahankan hanya untuk jalur admin.

## Tahapan pengerjaan

1. Founder: daftar FlowKirim, hubungkan nomor WA pengirim, berikan token API
   + session_id (disimpan di Supabase secrets).
2. Migrasi: tabel OTP + RLS.
3. Edge Function: `request-otp` + `verify-otp` + provider abstraction
   (FlowKirim).
4. LoginPage: form WA OTP, hapus magic link user, pertahankan jalur admin.
5. Penautan nomor untuk user lama (lihat "Terbuka").
6. QA: kirim OTP, verifikasi, rate limit, expiry, percobaan gagal, login
   Google, login admin, user lama.

## Terbuka (butuh keputusan founder)

- Nomor WA pengirim: nomor apa? (Butuh nomor khusus RewangOS.)
- Penautan nomor untuk user lama: lewat mana? Usulan: setelah masuk via
  Google, satu langkah tautkan nomor WA; atau saat login WA dengan nomor yang
  belum tertaut, tawarkan tautkan ke akun yang sudah ada via Google.
- Batas volume tier gratis FlowKirim: cek di dashboard FlowKirim.

## Bukan tujuan

- Tidak mengubah peran (permanen), kredit, klaim, atau direktori.
- Tidak membangun SMS OTP.
- Tidak memindahkan admin ke OTP WA.
