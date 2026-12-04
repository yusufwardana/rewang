-- Perbaikan baca publik foto portofolio (4 Des 2026): kebijakan SELECT awal
-- memakai subquery langsung ke workers/worker_accounts, yang ikut RLS
-- tabel-tabel itu sehingga untuk anon hasilnya kosong — foto ada di DB
-- (terverifikasi 3 baris worker 19) tapi tidak tampil di profil publik.
-- Pemeriksaan dipindah ke fungsi SECURITY DEFINER supaya RLS tabel
-- rujukan tidak memblokirnya. Terapkan ke database live lewat Supabase
-- SQL Editor (proyek dwpasfqouausborhsdpd).
begin;

create or replace function public.worker_portfolio_visible(p_worker_id bigint)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workers w where w.id = p_worker_id and w.listing_active = true)
      or exists (select 1 from public.worker_accounts a where a.worker_id = p_worker_id and a.user_id = auth.uid());
$$;

revoke all on function public.worker_portfolio_visible(bigint) from public;
grant execute on function public.worker_portfolio_visible(bigint) to anon, authenticated;

drop policy if exists "Foto portofolio tampil publik" on public.worker_portfolio_photos;
create policy "Foto portofolio tampil publik" on public.worker_portfolio_photos
  for select using (public.worker_portfolio_visible(worker_portfolio_photos.worker_id));

notify pgrst, 'reload schema';
commit;
