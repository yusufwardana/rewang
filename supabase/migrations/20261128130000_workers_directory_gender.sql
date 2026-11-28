-- Batch 1 UI/UX 28 Nov 2026: expose jenis_kelamin via workers_directory so the
-- WhatsApp greeting on the homepage uses the worker's recorded gender
-- ("perempuan" -> "Bu", "laki-laki" -> "Pak", otherwise "Kak") instead of
-- guessing from the name prefix ("Budi" was greeted as "Bu").
-- Additive only: same view, same security_invoker setting, one extra column.
-- Does NOT change which rows are visible.
-- FILE ONLY — not applied to the live database by this commit. Apply via
-- Supabase SQL Editor (project dwpasfqouausborhsdpd) when approved.

create or replace view public.workers_directory with (security_invoker = true) as
select id,nama,kategori,kecamatan,tarif_harian,is_verified,is_available,rating,total_job,
       deskripsi,pengalaman,keahlian,portofolio,reviews,foto_profil_url,jenis_kelamin from public.workers;

notify pgrst, 'reload schema';
