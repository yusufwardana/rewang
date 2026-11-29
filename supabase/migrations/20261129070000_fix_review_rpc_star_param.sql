-- Perbaikan RPC ulasan (submit_worker_review) — DUA cacat, keduanya membuat
-- SEMUA simpan ulasan gagal sejak fitur ini dibuat (0 ulasan sungguhan pernah
-- tersimpan; ulasan yang tampil selama ini hanya data dummy seed).
-- Cacat 1 (42883): parameter p_stars smallint tidak bisa dicocokkan dengan
-- argumen integer/bigint yang dikirim aplikasi lewat PostgREST ("function
-- does not exist"). Diubah ke bigint (menerima integer maupun bigint).
-- Cacat 2 (42702): nama kolom hasil RETURNS TABLE (id, worker_id, ...) bentrok
-- dengan nama kolom di query badan fungsi sehingga Postgres menolak referensi
-- "id" sebagai ambigu. Semua referensi kolom kini dikualifikasi dengan alias
-- tabel (u/p/w/uc/b/wr).
-- Sekalian: nama penulis fallback 'Pencari kerja' -> 'User' (konsisten dengan
-- penggantian label peran 29 Nov 2026). Fungsi harus di-DROP dulu karena
-- CREATE OR REPLACE tidak bisa mengubah tipe parameter (error 42P13).
-- Koreksi: RETURNING pada INSERT juga harus dikualifikasi
-- (returning worker_reviews.id) — referensi 'id' tanpa kualifikasi di sana
-- ikut ambigu (42702) karena kolom hasil RETURNS TABLE.

drop function if exists public.submit_worker_review(bigint, smallint, text);

create or replace function public.submit_worker_review(p_worker_id bigint, p_stars bigint, p_comment text)
returns table (id uuid, worker_id bigint, author_name text, author_area text, review_text text, stars smallint, created_at timestamptz, updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_area text;
  v_comment text;
  v_existing uuid;
begin
  if v_uid is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  -- Bukan worker: peran worker bisa tersimpan di app_metadata ATAU di
  -- public.profiles (claim_user_role hanya menulis profiles; get_my_role
  -- membaca keduanya). Versi lama hanya mengecek app_metadata sehingga
  -- worker yang klaim lewat pemilih peran bisa lolos — perbaiki di sini.
  if coalesce((select raw_app_meta_data ->> 'role' from auth.users u where u.id = v_uid), '') = 'worker'
     or exists (select 1 from public.profiles p where p.user_id = v_uid and p.role = 'worker') then
    raise exception 'Workers cannot review' using errcode = '42501';
  end if;
  if p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'Stars must be between 1 and 5' using errcode = '22003';
  end if;
  v_comment := btrim(coalesce(regexp_replace(coalesce(p_comment, ''), '<[^>]*>', '', 'g'), ''));
  if char_length(v_comment) > 500 then
    raise exception 'Comment too long' using errcode = '22001';
  end if;
  if not exists (select 1 from public.workers w where w.id = p_worker_id and w.is_verified is true) then
    raise exception 'Worker not found' using errcode = '02000';
  end if;
  -- Kontak dibuka: tabel ASLI public.unlocked_contacts (buyer_id, worker_id).
  if not exists (select 1 from public.unlocked_contacts uc where uc.buyer_id = v_uid and uc.worker_id = p_worker_id) then
    raise exception 'Contact not unlocked' using errcode = '42501';
  end if;
  select nama, kecamatan into v_name, v_area from public.buyers b where b.id = v_uid;
  if coalesce(btrim(v_name), '') = '' then
    select split_part(email, '@', 1) into v_name from auth.users u where u.id = v_uid;
  end if;
  if coalesce(btrim(v_name), '') = '' then v_name := 'User'; end if;
  select wr.id into v_existing from public.worker_reviews wr
    where wr.worker_id = p_worker_id and wr.buyer_id = v_uid;
  if v_existing is not null then
    update public.worker_reviews wr set
      author_name = btrim(v_name),
      author_area = nullif(btrim(coalesce(v_area, '')), ''),
      review_text = v_comment,
      stars = p_stars,
      updated_at = now()
    where wr.id = v_existing;
  else
    insert into public.worker_reviews (worker_id, buyer_id, author_name, author_area, review_text, stars)
    values (p_worker_id, v_uid, btrim(v_name), nullif(btrim(coalesce(v_area, '')), ''), v_comment, p_stars)
    returning worker_reviews.id into v_existing;
  end if;
  return query select r.id, r.worker_id, r.author_name, r.author_area, r.review_text, r.stars, r.created_at, r.updated_at
    from public.worker_reviews r where r.id = v_existing;
end;
$$;

revoke all on function public.submit_worker_review(bigint, bigint, text) from public, anon;
grant execute on function public.submit_worker_review(bigint, bigint, text) to authenticated;
