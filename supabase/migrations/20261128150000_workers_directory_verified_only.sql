-- Halaman profil publik per slug + tutup endpoint dari pekerja belum terverifikasi.
-- 29 Nov 2026 — MENGGANTIKAN catatan lama file ini (definisi view tanpa slug dan
-- tanpa grant; file lama itu belum pernah diterapkan ke database live).
--
-- ISI:
--   0. Backfill slug untuk pekerja yang slug-nya masih kosong (seed lama dibuat
--      sebelum kolom slug ada). Aturan sama dengan slugFromName() di
--      lib/worker-intake.ts: huruf kecil, non-alfanumerik jadi "-", tanpa "-"
--      di ujung. Hanya mengisi yang kosong; slug yang sudah ada TIDAK diubah.
--      Derivasi yang ambigu (dua pekerja menghasilkan slug sama) dilewati,
--      bukan digagalkan — migrasi tidak boleh gagal karena itu.
--   1. View workers_directory dibuat ulang: tambah kolom slug + hanya baris
--      is_verified (pekerja belum disetujui admin tidak lagi terekspos lewat
--      Data API publik). Semua kolom view yang ada dipertahankan.
--   2. Grant: view ini security_invoker — anon/authenticated butuh SELECT pada
--      kolom-kolom tabel workers yang dipakai view. Grant slug WAJIB (pelajaran
--      insiden 13:04 WIB: kolom jenis_kelamin tanpa grant membuat direktori
--      gagal total). Grant jenis_kelamin dicantumkan juga di sini karena
--      migrasi 20261128130000 tidak memuatnya di file (grant itu hanya
--      diterapkan manual di SQL Editor).
-- Terapkan via Supabase SQL Editor (project dwpasfqouausborhsdpd) bila disetujui
-- founder. Aman diulang. Dashboard admin tidak terpengaruh (memakai RPC
-- admin_list_dashboard_workers, bukan view ini).
-- FILE ONLY — belum diterapkan ke database live.

-- 0. Backfill slug kosong dari nama (aturan sama dengan slugFromName).
with derived as (
  select id,
    lower(regexp_replace(regexp_replace(btrim(nama), '[^A-Za-z0-9]+', '-', 'g'), '(^-+|-+$)', '', 'g')) as new_slug
  from public.workers
  where slug is null or slug = ''
),
dedup as (
  select id, new_slug, count(*) over (partition by new_slug) as n
  from derived
)
update public.workers w
set slug = d.new_slug
from dedup d
where w.id = d.id
  and d.new_slug <> ''
  and d.n = 1
  and not exists (
    select 1 from public.workers o where o.id <> w.id and o.slug = d.new_slug
  );

-- 1. View: tambah slug + filter hanya pekerja terverifikasi.
create or replace view public.workers_directory with (security_invoker = true) as
select id,nama,kategori,kecamatan,tarif_harian,is_verified,is_available,rating,total_job,
       deskripsi,pengalaman,keahlian,portofolio,reviews,foto_profil_url,jenis_kelamin,slug
from public.workers
where is_verified is true;

-- 2. Izin baca kolom baru (dan jenis_kelamin yang grant-nya belum ada di file).
grant select (slug) on public.workers to anon, authenticated;
grant select (jenis_kelamin) on public.workers to anon, authenticated;
grant select on public.workers_directory to anon, authenticated;

notify pgrst, 'reload schema';
