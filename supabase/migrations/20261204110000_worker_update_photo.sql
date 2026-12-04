-- Foto profil worker: ganti langsung dari dashboard, tampil seketika tanpa
-- persetujuan admin (keputusan founder 4 Des 2026). File ini hanya ditambahkan
-- ke repo; terapkan ke database live lewat Supabase SQL Editor
-- (proyek dwpasfqouausborhsdpd). Foto lama tidak dihapus otomatis — file yatim
-- di bucket worker-public-media bisa dibersihkan berkala.
begin;

create or replace function public.worker_update_photo(
  p_worker_id bigint, p_photo_url text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_caller uuid := auth.uid();
  v_linked bigint;
  v_path text;
begin
  if v_caller is null then raise exception 'Authentication required'; end if;
  select a.worker_id into v_linked from public.worker_accounts a where a.user_id = v_caller;
  if v_linked is null or v_linked <> p_worker_id then
    raise exception 'Worker account is not linked' using errcode = '42501';
  end if;
  -- URL harus foto profil di bucket publik, di folder milik akun sendiri.
  if p_photo_url is null
    or p_photo_url !~ ('^https?://[a-zA-Z0-9.:-]+/storage/v1/object/public/worker-public-media/' || v_caller::text || '/[0-9a-f-]{36}/profil\.(jpg|png|webp)$') then
    raise exception 'Invalid photo' using errcode = '22023';
  end if;
  v_path := substring(p_photo_url from '/worker-public-media/(.*)$');
  if not exists (select 1 from storage.objects where bucket_id = 'worker-public-media' and name = v_path) then
    raise exception 'Invalid photo' using errcode = '22023';
  end if;
  if not exists (select 1 from public.workers w where w.id = p_worker_id) then
    raise exception 'Worker not found' using errcode = 'P0002';
  end if;
  update public.workers set foto_profil_url = p_photo_url where id = p_worker_id;
  return p_photo_url;
end;
$$;
revoke all on function public.worker_update_photo(bigint, text) from public, anon;
grant execute on function public.worker_update_photo(bigint, text) to authenticated;

notify pgrst, 'reload schema';
commit;
