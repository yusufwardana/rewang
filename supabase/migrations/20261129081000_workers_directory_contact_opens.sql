-- "Pekerja Populer": urutan berdasarkan jumlah kontak yang dibuka (sinyal asli),
-- bukan rating/total_job (kolom seed statis yang tidak pernah berubah).
-- View workers_directory dibuat ulang dengan kolom contact_opens = jumlah baris
-- unlocked_contacts per worker. Semua kolom lama dipertahankan dengan urutan
-- yang sama, filter hanya pekerja terverifikasi dipertahankan,
-- security_invoker dipertahankan.
--
-- CATATAN RLS: unlocked_contacts memakai RLS (policy unlocked_read_own: tiap
-- akun hanya melihat bukaannya sendiri; anon tidak melihat apa pun). Karena
-- view ini security_invoker, hitungannya mengikuti siapa yang melihat:
-- pembeli yang login melihat jumlah bukaannya sendiri per worker (untuk akun
-- demo buyer: worker 2, 10, 1, 5 masing-masing 1), pengunjung tanpa login
-- melihat 0 untuk semua sehingga urutan jatuh ke tie-break (tersedia, nama).
-- Grant SELECT ke anon di bawah WAJIB agar direktori publik tidak gagal
-- (tanpa grant, anon kena permission denied saat view menyentuh
-- unlocked_contacts); isi nomor WA tetap terlindungi RLS (anon: 0 baris).
-- Terapkan via Supabase SQL Editor bila disetujui founder. Aman diulang.

create or replace view public.workers_directory with (security_invoker = true) as
select w.id, w.nama, w.kategori, w.kecamatan, w.tarif_harian, w.is_verified, w.is_available,
       w.rating, w.total_job, w.deskripsi, w.pengalaman, w.keahlian, w.portofolio, w.reviews,
       w.foto_profil_url, w.jenis_kelamin, w.slug,
       count(uc.id)::bigint as contact_opens
from public.workers w
left join public.unlocked_contacts uc on uc.worker_id = w.id
where w.is_verified is true
group by w.id;

grant select on public.unlocked_contacts to anon, authenticated;
grant select on public.workers_directory to anon, authenticated;

notify pgrst, 'reload schema';
