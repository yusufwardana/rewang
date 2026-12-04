-- Foto hasil pekerjaan worker: maksimal 5 foto per pekerja, tampil di profil
-- publik langsung tanpa persetujuan admin (mengikuti keputusan foto profil
-- 4 Des 2026). File ini hanya ditambahkan ke repo; terapkan ke database
-- live lewat Supabase SQL Editor (proyek dwpasfqouausborhsdpd).
begin;

create table if not exists public.worker_portfolio_photos (
  id bigint generated always as identity primary key,
  worker_id bigint not null references public.workers(id) on delete cascade,
  photo_url text not null,
  created_at timestamptz not null default now()
);

alter table public.worker_portfolio_photos enable row level security;

drop policy if exists "Foto portofolio tampil publik" on public.worker_portfolio_photos;
create policy "Foto portofolio tampil publik" on public.worker_portfolio_photos
  for select using (
    exists (select 1 from public.workers w where w.id = worker_portfolio_photos.worker_id and w.listing_active = true)
    or exists (select 1 from public.worker_accounts a where a.worker_id = worker_portfolio_photos.worker_id and a.user_id = auth.uid())
  );

-- Tambah foto: hanya akun yang tertaut ke pekerja itu; maksimal 5 foto;
-- URL harus foto portofolio di bucket publik, di folder milik akun sendiri,
-- dan objeknya harus sudah ada di storage.
create or replace function public.worker_add_portfolio_photo(
  p_worker_id bigint, p_photo_url text
) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_caller uuid := auth.uid();
  v_linked bigint;
  v_path text;
  v_count int;
  v_id bigint;
begin
  if v_caller is null then raise exception 'Authentication required'; end if;
  select a.worker_id into v_linked from public.worker_accounts a where a.user_id = v_caller;
  if v_linked is null or v_linked <> p_worker_id then
    raise exception 'Worker account is not linked' using errcode = '42501';
  end if;
  select count(*) into v_count from public.worker_portfolio_photos where worker_id = p_worker_id;
  if v_count >= 5 then
    raise exception 'Maksimal 5 foto hasil pekerjaan' using errcode = '22023';
  end if;
  if p_photo_url is null
    or p_photo_url !~ ('^https?://[a-zA-Z0-9.:-]+/storage/v1/object/public/worker-public-media/' || v_caller::text || '/[0-9a-f-]{36}/portofolio\.(jpg|png|webp)$') then
    raise exception 'Invalid photo' using errcode = '22023';
  end if;
  v_path := substring(p_photo_url from '/worker-public-media/(.*)$');
  if not exists (select 1 from storage.objects where bucket_id = 'worker-public-media' and name = v_path) then
    raise exception 'Invalid photo' using errcode = '22023';
  end if;
  if not exists (select 1 from public.workers w where w.id = p_worker_id) then
    raise exception 'Worker not found' using errcode = 'P0002';
  end if;
  insert into public.worker_portfolio_photos (worker_id, photo_url) values (p_worker_id, p_photo_url) returning id into v_id;
  return v_id;
end;
$$;

-- Hapus foto: hanya akun yang tertaut ke pekerja pemilik foto itu.
-- File di storage dihapus klien setelah baris terhapus.
create or replace function public.worker_delete_portfolio_photo(
  p_photo_id bigint
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_caller uuid := auth.uid();
  v_owner bigint;
begin
  if v_caller is null then raise exception 'Authentication required'; end if;
  select p.worker_id into v_owner from public.worker_portfolio_photos p where p.id = p_photo_id;
  if v_owner is null then
    raise exception 'Photo not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.worker_accounts a where a.user_id = v_caller and a.worker_id = v_owner) then
    raise exception 'Worker account is not linked' using errcode = '42501';
  end if;
  delete from public.worker_portfolio_photos where id = p_photo_id;
end;
$$;

revoke all on function public.worker_add_portfolio_photo(bigint, text) from public, anon;
grant execute on function public.worker_add_portfolio_photo(bigint, text) to authenticated;
revoke all on function public.worker_delete_portfolio_photo(bigint) from public, anon;
grant execute on function public.worker_delete_portfolio_photo(bigint) to authenticated;

notify pgrst, 'reload schema';
commit;
