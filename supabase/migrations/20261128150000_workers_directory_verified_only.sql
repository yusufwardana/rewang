-- CATATAN 28 Nov 2026 — BELUM diterapkan ke database live.
-- Perbaikan server-side lanjutan untuk temuan "pekerja belum terverifikasi
-- tampil di direktori publik": view workers_directory saat ini tidak punya
-- WHERE, jadi baris pekerja yang belum disetujui admin masih bisa dibaca
-- lewat Data API publik (anon). Perbaikan App.tsx (filter is_verified saat
-- memuat direktori) sudah menutup tampilan publik; migrasi ini menutup
-- sumber datanya supaya baris tersebut tidak lagi terekspos sama sekali.
-- Terapkan via Supabase SQL Editor (project dwpasfqouausborhsdpd) bila
-- disetujui founder. Aman untuk admin: dashboard admin memakai RPC
-- admin_list_dashboard_workers (bukan view ini); satu-satunya pemakaian
-- view lain di RoleDashboards hanya lookup id/nama untuk klaim dari kontak
-- yang sudah terbuka (pekerja terverifikasi).
-- TIDAK mengubah kolom, hanya menambah filter baris.

create or replace view public.workers_directory with (security_invoker = true) as
select id,nama,kategori,kecamatan,tarif_harian,is_verified,is_available,rating,total_job,
       deskripsi,pengalaman,keahlian,portofolio,reviews,foto_profil_url,jenis_kelamin from public.workers
where is_verified is true;

notify pgrst, 'reload schema';
