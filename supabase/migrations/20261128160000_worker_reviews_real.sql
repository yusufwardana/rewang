-- Ulasan asli pekerja — PERBAIKAN (28 Nov 2026).
-- Menggantikan versi pertama file ini yang gagal diterapkan di SQL Editor
-- (error 42703 "column booking_id does not exist", 28 Nov 21:12-21:20 WIB).
--
-- SKEMA LIVE YANG DIVERIFIKASI (28 Nov 2026, SELECT read-only di
-- proyek dwpasfqouausborhsdpd — tidak ada yang berubah):
--   public.worker_reviews SUDAH ADA: id uuid, worker_id bigint (FK ke
--     workers.id), buyer_id uuid, author_name text, author_area text,
--     review_text text, stars smallint, created_at timestamptz,
--     updated_at timestamptz. TIDAK ADA kolom booking_id / reviewer_id /
--     rating / comment.
--   public.bookings TIDAK ADA. public.workers.id adalah bigint.
--   Kontak dibuka dicatat di public.unlocked_contacts (buyer_id uuid,
--     worker_id bigint, purchase_id uuid, status active/reported/refunded)
--     — tabel ini SUDAH ADA sejak 20261114190000_rewangos_demand_payments.sql
--     dan dipakai aplikasi (App.tsx) + RPC unlock_worker_contact.
--   public.buyers: id uuid, email, nama, no_wa, kecamatan, tipe_buyer.
--   Peran tersimpan di public.profiles (claim_user_role hanya menulis
--     profiles; get_my_role membaca app_metadata dulu lalu profiles).
--
-- CATATAN KEJUJURAN: versi pertama file ini (head aa033eec) TIDAK mengandung
-- kata booking_id sama sekali (dicek repo-wide: 0 hasil) — jadi error itu
-- tidak mungkin berasal dari isi file ini. Kemungkinan besar SQL Editor
-- menjalankan konten lain bersamaan (tempelan lain / file lain). Penulisan
-- ulang ini dibuat seminimal mungkin dan seaman mungkin agar TIDAK ADA lagi
-- yang bisa merujuk ke kolom/tabel yang tidak ada:
--   - TIDAK ADA referensi ke booking_id, bookings, reviewer_id, atau kolom
--     rating/comment. Kolom yang dipakai: review_text. Argumen RPC p_comment
--     adalah nama parameter yang SUDAH dipakai panggilan UI di App.tsx,
--     bukan kolom — jangan diganti namanya.
--   - TIDAK ADA FK uuid ke workers.id (bigint) — parameter p_worker_id bigint.
--   - Pemeriksaan skema di awal (bagian 0): bila kolom/tabel yang dibutuhkan
--     tidak ada, migrasi berhenti dengan pesan yang menyebut persis apa yang
--     hilang (bukan error 42703 samar).
-- Aman diulang (IF NOT EXISTS / DROP POLICY IF EXISTS / CREATE OR REPLACE /
-- pemeriksaan pg_constraint). TIDAK mengubah data lama.
-- File ini BOLEH ditulis ulang di tempat karena versi gagal BELUM PERNAH
-- berhasil diterapkan di mana pun.
-- Terapkan via Supabase SQL Editor (Chrome founder) — tanpa itu, UI ulasan
-- tetap jalan tapi simpan/baca ulasan gagal (RPC belum ada).

-- 0. Pemeriksaan skema: gagal cepat dengan pesan jelas bila ada yang kurang.
--    (updated_at TIDAK dicek di sini karena justru ditambahkan bagian 1.)
do $$
declare
  v_missing text;
begin
  select string_agg(x.need, ', ')
    into v_missing
  from (values
    ('worker_reviews.worker_id'), ('worker_reviews.buyer_id'),
    ('worker_reviews.author_name'), ('worker_reviews.author_area'),
    ('worker_reviews.review_text'), ('worker_reviews.stars'),
    ('worker_reviews.created_at'),
    ('unlocked_contacts.buyer_id'), ('unlocked_contacts.worker_id'),
    ('workers.id'), ('workers.is_verified'),
    ('buyers.nama'), ('buyers.kecamatan'),
    ('profiles.user_id'), ('profiles.role')
  ) as x(need)
  where not exists (
    select 1 from information_schema.columns c
    where c.table_schema = 'public'
      and (c.table_name || '.' || c.column_name) = x.need
  );
  if v_missing is not null then
    raise exception 'Migrasi ulasan: skema live tidak cocok, kolom hilang: %', v_missing using errcode = '42703';
  end if;
end $$;

-- 1. Kolom updated_at (sudah ada di live; no-op bila ada).
alter table public.worker_reviews add column if not exists updated_at timestamptz not null default now();

-- 2. Satu ulasan per buyer per worker (hanya bila belum ada + tanpa duplikat lama).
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

-- 3. Baca publik: siapa pun (anon + login) bisa membaca ulasan yang terbit.
grant select on public.worker_reviews to anon, authenticated;
drop policy if exists worker_reviews_read_public on public.worker_reviews;
create policy worker_reviews_read_public on public.worker_reviews
  for select to anon, authenticated using (true);

-- 4. Tulis HANYA lewat RPC (tanpa policy insert/update): klien tidak bisa
--    menulis langsung ke tabel.
-- 5. Hapus oleh admin (untuk moderasi nanti; belum ada UI-nya).
grant delete on public.worker_reviews to authenticated;
drop policy if exists worker_reviews_delete_admin on public.worker_reviews;
create policy worker_reviews_delete_admin on public.worker_reviews
  for delete to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- 6. RPC tulis ulasan (SECURITY DEFINER, melewati RLS).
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
  -- Bukan worker: peran worker bisa tersimpan di app_metadata ATAU di
  -- public.profiles (claim_user_role hanya menulis profiles; get_my_role
  -- membaca keduanya). Versi lama hanya mengecek app_metadata sehingga
  -- worker yang klaim lewat pemilih peran bisa lolos — perbaiki di sini.
  if coalesce((select raw_app_meta_data ->> 'role' from auth.users where id = v_uid), '') = 'worker'
     or exists (select 1 from public.profiles where user_id = v_uid and role = 'worker') then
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
  -- Kontak dibuka: tabel ASLI public.unlocked_contacts (buyer_id, worker_id).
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
