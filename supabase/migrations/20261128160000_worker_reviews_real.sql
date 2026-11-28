-- Ulasan asli pekerja (28 Nov 2026).
-- Tabel public.worker_reviews sudah ada sejak 20261114190000_rewangos_demand_payments.sql
-- (id, worker_id, buyer_id, author_name, author_area, review_text, stars, created_at)
-- tapi tidak pernah dipakai: RLS aktif tanpa policy dan tanpa grant, jadi tidak
-- ada yang bisa membaca atau menulisnya. Ulasan yang tampil selama ini berasal
-- dari kolom seed workers.reviews (sudah disembunyikan dari aplikasi).
-- Migrasi ini menghidupkan tabel itu untuk ulasan sungguhan:
--   (1) satu ulasan per buyer per worker (kunci unik + upsert di RPC),
--   (2) baca publik untuk anon + login,
--   (3) tulis HANYA lewat RPC submit_worker_review (SECURITY DEFINER) yang
--       memeriksa: pemanggil login, bukan worker, worker ada + terverifikasi,
--       dan pemanggil pernah membuka kontak worker itu (unlocked_contacts),
--   (4) hapus oleh admin (untuk moderasi nanti; belum ada UI-nya).
-- Aman diulang (IF NOT EXISTS / DROP POLICY IF EXISTS / CREATE OR REPLACE)
-- dan TIDAK mengubah data lama.
-- CATATAN: file ini HANYA di repo. Terapkan ke database live via Supabase
-- SQL Editor (Chrome founder) — tanpa itu, aplikasi tetap jalan tapi ulasan
-- asli belum bisa dibaca/ditulis (UI menyembunyikan agregat & form gagal
-- simpan dengan pesan generik).

-- 1. Kolom updated_at + kunci unik satu ulasan per buyer per worker.
alter table public.worker_reviews add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'worker_reviews_one_per_buyer') then
    if not exists (
      select 1 from (
        select worker_id, buyer_id from public.worker_reviews
        where buyer_id is not null group by worker_id, buyer_id having count(*) > 1
      ) d
    ) then
      alter table public.worker_reviews
        add constraint worker_reviews_one_per_buyer unique (worker_id, buyer_id);
    end if;
  end if;
end $$;

create index if not exists idx_worker_reviews_worker_created
  on public.worker_reviews (worker_id, created_at desc);

-- 2. Baca publik: siapa pun (anon + login) bisa membaca ulasan yang terbit.
grant select on public.worker_reviews to anon, authenticated;
drop policy if exists worker_reviews_read_public on public.worker_reviews;
create policy worker_reviews_read_public on public.worker_reviews
  for select to anon, authenticated using (true);

-- 3. Tulis HANYA lewat RPC (tanpa policy insert/update): klien tidak bisa
--    menulis langsung ke tabel.
-- 4. Hapus oleh admin (untuk moderasi nanti; belum ada UI-nya).
grant delete on public.worker_reviews to authenticated;
drop policy if exists worker_reviews_delete_admin on public.worker_reviews;
create policy worker_reviews_delete_admin on public.worker_reviews
  for delete to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- 5. RPC tulis ulasan (SECURITY DEFINER, melewati RLS).
create or replace function public.submit_worker_review(p_worker_id bigint, p_stars smallint, p_comment text)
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
  if coalesce((select raw_app_meta_data ->> 'role' from auth.users where id = v_uid), '') = 'worker' then
    raise exception 'Workers cannot review' using errcode = '42501';
  end if;
  if p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'Stars must be between 1 and 5' using errcode = '22003';
  end if;
  v_comment := btrim(coalesce(regexp_replace(coalesce(p_comment, ''), '<[^>]*>', '', 'g'), ''));
  if char_length(v_comment) > 500 then
    raise exception 'Comment too long' using errcode = '22001';
  end if;
  if not exists (select 1 from public.workers where id = p_worker_id and is_verified is true) then
    raise exception 'Worker not found' using errcode = '02000';
  end if;
  if not exists (select 1 from public.unlocked_contacts where buyer_id = v_uid and worker_id = p_worker_id) then
    raise exception 'Contact not unlocked' using errcode = '42501';
  end if;
  select nama, kecamatan into v_name, v_area from public.buyers where id = v_uid;
  if coalesce(btrim(v_name), '') = '' then
    select split_part(email, '@', 1) into v_name from auth.users where id = v_uid;
  end if;
  if coalesce(btrim(v_name), '') = '' then v_name := 'Pencari kerja'; end if;
  select id into v_existing from public.worker_reviews
    where worker_id = p_worker_id and buyer_id = v_uid;
  if v_existing is not null then
    update public.worker_reviews set
      author_name = btrim(v_name),
      author_area = nullif(btrim(coalesce(v_area, '')), ''),
      review_text = v_comment,
      stars = p_stars,
      updated_at = now()
    where id = v_existing;
  else
    insert into public.worker_reviews (worker_id, buyer_id, author_name, author_area, review_text, stars)
    values (p_worker_id, v_uid, btrim(v_name), nullif(btrim(coalesce(v_area, '')), ''), v_comment, p_stars)
    returning id into v_existing;
  end if;
  return query select r.id, r.worker_id, r.author_name, r.author_area, r.review_text, r.stars, r.created_at, r.updated_at
    from public.worker_reviews r where r.id = v_existing;
end;
$$;

revoke all on function public.submit_worker_review(bigint, smallint, text) from public, anon;
grant execute on function public.submit_worker_review(bigint, smallint, text) to authenticated;
