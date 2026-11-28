-- Sistem peran permanen (dikunci founder 28 Nov 2026): peran dipilih saat daftar
-- dan TIDAK bisa diubah dari UI. Worker boleh daftar sendiri atau didaftarkan admin;
-- buyer tidak bisa menjadi worker. Penautan akun worker terjadi otomatis saat login:
-- baris yang didaftarkan akun itu sendiri (registered_by) atau yang dicatat admin
-- dengan email login yang sama (workers.login_email). TIDAK ada undangan/link.
-- File ini hanya ditambahkan ke repo; terapkan ke database live lewat
-- Supabase SQL Editor (proyek dwpasfqouausborhsdpd).
begin;

-- Tabel peran: satu baris per pengguna. Admin ditentukan lewat app_metadata
-- (tetap seperti sebelumnya) dan dicerminkan ke sini oleh backfill di bawah.
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'worker', 'buyer')),
  role_set_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
drop policy if exists profiles_read_own on public.profiles;
create policy profiles_read_own on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));
-- Tanpa policy tulis: peran hanya berubah lewat RPC klaim (sekali) atau SQL admin.

-- Backfill: admin dari app_metadata dulu, lalu worker dari worker_accounts,
-- sisanya buyer.
insert into public.profiles (user_id, role)
  select u.id, 'admin' from auth.users u
  where coalesce(u.raw_app_meta_data ->> 'role', '') = 'admin'
  on conflict (user_id) do nothing;
insert into public.profiles (user_id, role)
  select a.user_id, 'worker' from public.worker_accounts a
  where a.user_id is not null
  on conflict (user_id) do nothing;
insert into public.profiles (user_id, role)
  select u.id, 'buyer' from auth.users u
  on conflict (user_id) do nothing;

-- RPC: baca peran sendiri. Admin dari app_metadata diutamakan (sumber lama).
create or replace function public.get_my_role()
returns text language plpgsql security definer set search_path = '' as $$
declare v_role text;
begin
  if auth.uid() is null then return null; end if;
  select raw_app_meta_data ->> 'role' into v_role from auth.users where id = auth.uid();
  if v_role = 'admin' then return 'admin'; end if;
  select role into v_role from public.profiles where user_id = auth.uid();
  return v_role;
end;
$$;
revoke all on function public.get_my_role() from public, anon;
grant execute on function public.get_my_role() to authenticated;

-- RPC: klaim peran sekali. Hanya 'worker'/'buyer'; admin tidak bisa diklaim.
create or replace function public.claim_user_role(p_role text)
returns text language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if p_role not in ('worker', 'buyer') then
    raise exception 'Invalid role' using errcode = '22023';
  end if;
  if coalesce((select raw_app_meta_data ->> 'role' from auth.users where id = v_uid), '') = 'admin' then
    raise exception 'Role already set' using errcode = '22023';
  end if;
  insert into public.profiles (user_id, role) values (v_uid, p_role);
  return p_role;
exception when unique_violation then
  raise exception 'Role already set' using errcode = '22023';
end;
$$;
revoke all on function public.claim_user_role(text) from public, anon;
grant execute on function public.claim_user_role(text) to authenticated;

-- Email login pekerja, dicatat admin saat mendaftarkan pekerja (form intake).
-- Dipakai penautan otomatis. Dibiarkan kosong bila tidak dicatat.
alter table public.workers add column if not exists login_email text;

-- RPC: tautkan akun login ke profil worker-nya, tanpa undangan. Dipanggil setiap
-- kali /pekerja dimuat; bila sudah tertaut, kembalikan tautan yang ada.
-- Cocokkan: (1) baris yang didaftarkan akun ini sendiri (registered_by),
-- (2) baris yang dicatat admin dengan email login ini (login_email).
-- Akun buyer ditolak (keputusan founder 13:22: buyer tidak bisa menjadi worker).
create or replace function public.link_worker_account()
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_caller uuid := auth.uid();
  v_email text;
  v_worker_id bigint;
  v_linked bigint;
begin
  if v_caller is null then return null; end if;
  select worker_id into v_linked from public.worker_accounts where user_id = v_caller;
  if found then return v_linked; end if;
  if exists (select 1 from public.profiles p
    where p.user_id = v_caller and p.role = 'buyer')
  then raise exception 'Akun ini terdaftar sebagai pencari kerja dan tidak bisa menjadi pekerja.' using errcode = '42501'; end if;
  select lower(email) into v_email from auth.users where id = v_caller;
  select w.id into v_worker_id from public.workers w
    where w.registered_by = v_caller
    order by w.registered_at desc nulls last, w.id desc limit 1;
  if v_worker_id is null and v_email is not null then
    select w.id into v_worker_id from public.workers w
      where lower(btrim(w.login_email)) = v_email
      order by w.id desc limit 1;
  end if;
  if v_worker_id is null then return null; end if;
  insert into public.worker_accounts (worker_id, user_id)
    values (v_worker_id, v_caller)
    on conflict (worker_id) do nothing
    returning worker_id into v_linked;
  if v_linked is null then
    select worker_id into v_linked from public.worker_accounts where user_id = v_caller;
  end if;
  return v_linked;
end;
$$;
revoke all on function public.link_worker_account() from public, anon;
grant execute on function public.link_worker_account() to authenticated;

-- Intake admin: simpan email login pekerja (p_worker ->> 'email') ke login_email.
-- Definisi lengkap disalin dari supabase/migrations/20261114210000_admin_worker_intake.sql
-- dengan satu tambahan: kolom login_email. Tanpa validasi baru — email kosong
-- disimpan sebagai null.
create or replace function worker_intake_private.create_worker(
  p_worker jsonb, p_upload_folder text, p_profile_path text, p_ktp_path text,
  p_portfolios jsonb, p_public_base text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_admin uuid := worker_intake_private.assert_admin();
  v_name text := btrim(p_worker ->> 'nama_lengkap');
  v_phone text := p_worker ->> 'no_wa';
  v_base_slug text := p_worker ->> 'slug';
  v_slug text := v_base_slug;
  v_worker_id bigint;
  v_suffix integer := 1;
  v_verified boolean := (p_worker ->> 'is_verified')::boolean;
  v_available boolean := (p_worker ->> 'is_available')::boolean;
  v_daily integer := (p_worker ->> 'tarif_harian')::integer;
  v_hourly integer := (p_worker ->> 'tarif_per_jam')::integer;
  v_years integer := (p_worker ->> 'pengalaman_tahun')::integer;
  v_birth date := nullif(p_worker ->> 'tanggal_lahir', '')::date;
  v_gender text := nullif(p_worker ->> 'jenis_kelamin', '');
  v_bio text := nullif(btrim(p_worker ->> 'bio'), '');
  v_skills text[];
  v_item jsonb;
  v_path text;
  v_title text;
  v_position integer := 0;
begin
  if (p_worker ->> 'izin_sebar_nomor')::boolean is distinct from true
    or coalesce(char_length(v_name), 0) not between 1 and 120
    or v_phone is null or v_phone !~ '^08[0-9]{8,11}$'
    or v_base_slug is null or v_base_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_base_slug) > 160
    or coalesce(char_length(btrim(p_worker ->> 'kategori_utama')), 0) not between 1 and 100
    or coalesce(char_length(btrim(p_worker ->> 'kecamatan')), 0) not between 1 and 100
    or coalesce(char_length(btrim(p_worker ->> 'kelurahan')), 0) not between 1 and 100
    or coalesce(char_length(btrim(p_worker ->> 'kabupaten_kota')), 0) not between 1 and 100
    or char_length(p_worker ->> 'nama_panggilan') > 60 or char_length(v_bio) > 200
    or v_daily is null or v_daily < 1 or v_hourly < 1 or v_years not between 0 and 100
    or v_gender not in ('perempuan', 'laki-laki') or v_birth > (now() at time zone 'Asia/Jakarta')::date
    or v_verified is null or v_available is null
  then raise exception 'Invalid worker details' using errcode = '22023'; end if;

  if jsonb_typeof(p_portfolios) is distinct from 'array' or jsonb_array_length(p_portfolios) > 3
    or jsonb_typeof(p_worker -> 'keahlian') is distinct from 'array'
    or p_upload_folder is null or p_upload_folder !~ ('^' || v_admin::text || '/[0-9a-f-]{36}$')
    or p_public_base is null or p_public_base !~ '^https?://[a-zA-Z0-9.:-]+/storage/v1/object/public/worker-public-media$'
  then raise exception 'Invalid worker media or skills' using errcode = '22023'; end if;

  select coalesce(array_agg(distinct btrim(skill)), '{}'::text[]) into v_skills
    from jsonb_array_elements_text(p_worker -> 'keahlian') as skill
    where char_length(btrim(skill)) between 1 and 100;

  if p_profile_path is not null and (p_profile_path !~ ('^' || p_upload_folder || '/profil\.(jpg|png|webp)$')
    or not exists (select 1 from storage.objects where bucket_id = 'worker-public-media' and name = p_profile_path))
  then raise exception 'Invalid profile photo' using errcode = '22023'; end if;
  if p_ktp_path is not null and (p_ktp_path !~ ('^' || p_upload_folder || '/ktp\.(jpg|png|webp)$')
    or not exists (select 1 from storage.objects where bucket_id = 'worker-private-ktp' and name = p_ktp_path))
  then raise exception 'Invalid KTP photo' using errcode = '22023'; end if;

  -- Serialize checks for the same number across concurrent admin submissions.
  perform pg_advisory_xact_lock(71411, hashtext(v_phone));
  if worker_intake_private.phone_exists(v_phone) then
    raise exception 'WhatsApp number already registered' using errcode = 'RW001';
  end if;

  loop
    insert into public.workers (
      nama, kategori, kecamatan, tarif_harian, no_wa, is_verified, is_available, deskripsi, pengalaman,
      keahlian, portofolio, slug, nama_panggilan, jenis_kelamin, tanggal_lahir, foto_profil_url,
      kelurahan, kabupaten_kota, tarif_per_jam, pengalaman_tahun, login_email
    ) values (
      v_name, btrim(p_worker ->> 'kategori_utama'), btrim(p_worker ->> 'kecamatan'), v_daily, v_phone,
      v_verified, v_available, v_bio, case when v_years is not null then v_years || ' tahun' end,
      v_skills, nullif(btrim(p_portfolios -> 0 ->> 'title'), ''), v_slug,
      nullif(btrim(p_worker ->> 'nama_panggilan'), ''), v_gender, v_birth,
      case when p_profile_path is not null then p_public_base || '/' || p_profile_path end,
      btrim(p_worker ->> 'kelurahan'), btrim(p_worker ->> 'kabupaten_kota'), v_hourly, v_years,
      nullif(btrim(p_worker ->> 'email'), '')
    ) on conflict (slug) do nothing returning id into v_worker_id;
    exit when v_worker_id is not null;
    v_suffix := v_suffix + 1;
    v_slug := v_base_slug || '-' || v_suffix;
  end loop;

  insert into public.worker_skills (worker_id, skill)
    select v_worker_id, unnest(v_skills);
  for v_item in select value from jsonb_array_elements(p_portfolios) loop
    v_position := v_position + 1;
    v_title := btrim(v_item ->> 'title');
    v_path := v_item ->> 'path';
    if coalesce(char_length(v_title), 0) not between 1 and 120 or v_path is null
      or v_path !~ ('^' || p_upload_folder || '/portofolio-' || v_position || '\.(jpg|png|webp)$')
      or not exists (select 1 from storage.objects where bucket_id = 'worker-public-media' and name = v_path)
    then raise exception 'Invalid portfolio item' using errcode = '22023'; end if;
    insert into public.worker_portfolios (worker_id, position, title, media_url)
      values (v_worker_id, v_position, v_title, p_public_base || '/' || v_path);
  end loop;

  insert into public.worker_verifications (worker_id, foto_ktp_path, izin_sebar_nomor, test_called_at, recorded_by)
    values (v_worker_id, p_ktp_path, true, case when v_verified then now() end, v_admin);
  return v_slug;
end;
$$;

-- Daftar worker admin: tampilkan juga login_email yang tercatat.
-- Definisi lengkap disalin dari supabase/migrations/20261115122046_role_dashboards.sql
-- dengan satu tambahan: kolom login_email.
create or replace function public.admin_list_dashboard_workers()
returns table(
  worker_id bigint, nama text, kategori text, is_available boolean, listing_active boolean,
  consent_recorded_at timestamptz, consent_withdrawn_at timestamptz,
  account_email text, invited_email text, contact_opens bigint, login_email text
) language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') <> 'admin' then
    raise exception 'Admin role required' using errcode='42501';
  end if;
  return query
    select w.id,w.nama,w.kategori,w.is_available,w.listing_active,
      v.consent_recorded_at,v.consent_withdrawn_at,u.email::text,
      (select i.email from public.worker_invites i where i.worker_id=w.id
        and i.accepted_at is null and i.expires_at>now() order by i.created_at desc limit 1),
      (select count(*)::bigint from public.unlocked_contacts c where c.worker_id=w.id),
      w.login_email
    from public.workers w
    left join public.worker_verifications v on v.worker_id=w.id
    left join public.worker_accounts a on a.worker_id=w.id
    left join auth.users u on u.id=a.user_id
    order by w.id desc;
end;
$$;
revoke all on function public.admin_list_dashboard_workers() from public, anon;
grant execute on function public.admin_list_dashboard_workers() to authenticated;

-- Penegakan peran (keputusan founder 13:22): submit_worker_registration menolak
-- akun buyer. Definisi lengkap disalin dari
-- supabase/migrations/20261127150000_worker_self_registration.sql dengan satu
-- tambahan: pemeriksaan peran pemanggil setelah verifikasi email.
create or replace function public.submit_worker_registration(
  p_worker jsonb, p_upload_folder text, p_profile_path text, p_ktp_path text,
  p_portfolios jsonb, p_public_base text, p_consent_path text, p_consent_version text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_caller uuid := auth.uid();
  v_name text := btrim(p_worker ->> 'nama_lengkap');
  v_phone text := p_worker ->> 'no_wa';
  v_base_slug text := p_worker ->> 'slug';
  v_slug text := v_base_slug;
  v_worker_id bigint;
  v_suffix integer := 1;
  v_daily integer := (p_worker ->> 'tarif_harian')::integer;
  v_hourly integer := (p_worker ->> 'tarif_per_jam')::integer;
  v_years integer := (p_worker ->> 'pengalaman_tahun')::integer;
  v_birth date := nullif(p_worker ->> 'tanggal_lahir', '')::date;
  v_gender text := nullif(p_worker ->> 'jenis_kelamin', '');
  v_bio text := nullif(btrim(p_worker ->> 'bio'), '');
  v_skills text[];
  v_item jsonb;
  v_path text;
  v_title text;
  v_position integer := 0;
begin
  if v_caller is null then raise exception 'Authentication required'; end if;
  if not exists (select 1 from auth.users u
    where u.id = v_caller and u.email_confirmed_at is not null)
  then raise exception 'Verify this email address first' using errcode = '42501'; end if;
  if exists (select 1 from public.profiles p
    where p.user_id = v_caller and p.role = 'buyer')
  then raise exception 'Hanya akun pekerja yang bisa mendaftar sebagai pekerja.' using errcode = '42501'; end if;

  if (p_worker ->> 'izin_sebar_nomor')::boolean is distinct from true
    or coalesce(char_length(v_name), 0) not between 1 and 120
    or v_phone is null or v_phone !~ '^08[0-9]{8,11}$'
    or v_base_slug is null or v_base_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_base_slug) > 160
    or coalesce(char_length(btrim(p_worker ->> 'kategori_utama')), 0) not between 1 and 100
    or coalesce(char_length(btrim(p_worker ->> 'kecamatan')), 0) not between 1 and 100
    or coalesce(char_length(btrim(p_worker ->> 'kelurahan')), 0) not between 1 and 100
    or coalesce(char_length(btrim(p_worker ->> 'kabupaten_kota')), 0) not between 1 and 100
    or char_length(p_worker ->> 'nama_panggilan') > 60 or char_length(v_bio) > 200
    or v_daily is null or v_daily < 1 or v_hourly < 1 or v_years not between 0 and 100
    or v_gender not in ('perempuan', 'laki-laki') or v_birth > (now() at time zone 'Asia/Jakarta')::date
    or (p_worker ->> 'is_verified')::boolean is not false
    or (p_worker ->> 'is_available')::boolean is null
  then raise exception 'Invalid worker details' using errcode = '22023'; end if;

  if jsonb_typeof(p_portfolios) is distinct from 'array' or jsonb_array_length(p_portfolios) > 3
    or jsonb_typeof(p_worker -> 'keahlian') is distinct from 'array'
    or p_upload_folder is null or p_upload_folder !~ ('^' || v_caller::text || '/[0-9a-f-]{36}$')
    or p_consent_version is distinct from '2026-11-15'
    or p_consent_path is null
    or p_consent_path !~ ('^' || v_caller::text || '/[0-9a-f-]{36}/persetujuan\.(pdf|jpg|png|webp)$')
    or p_public_base is null or p_public_base !~ '^https?://[a-zA-Z0-9.:-]+/storage/v1/object/public/worker-public-media$'
  then raise exception 'Invalid worker media or skills' using errcode = '22023'; end if;

  select coalesce(array_agg(distinct btrim(skill)), '{}'::text[]) into v_skills
    from jsonb_array_elements_text(p_worker -> 'keahlian') as skill
    where char_length(btrim(skill)) between 1 and 100;

  if p_profile_path is not null and (p_profile_path !~ ('^' || p_upload_folder || '/profil\.(jpg|png|webp)$')
    or not exists (select 1 from storage.objects where bucket_id = 'worker-public-media' and name = p_profile_path))
  then raise exception 'Invalid profile photo' using errcode = '22023'; end if;
  if p_ktp_path is not null and (p_ktp_path !~ ('^' || p_upload_folder || '/ktp\.(jpg|png|webp)$')
    or not exists (select 1 from storage.objects where bucket_id = 'worker-private-ktp' and name = p_ktp_path))
  then raise exception 'Invalid KTP photo' using errcode = '22023'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'worker-private-consent' and name = p_consent_path)
  then raise exception 'Signed consent document is required' using errcode = '22023'; end if;

  -- Serialize checks for the same number across concurrent submissions.
  perform pg_advisory_xact_lock(71411, hashtext(v_phone));
  if exists (select 1 from public.workers w
    where worker_intake_private.local_phone(w.no_wa) = v_phone)
  then raise exception 'WhatsApp number already registered' using errcode = 'RW001'; end if;

  loop
    insert into public.workers (
      nama, kategori, kecamatan, tarif_harian, no_wa, is_verified, is_available, deskripsi, pengalaman,
      keahlian, portofolio, slug, nama_panggilan, jenis_kelamin, tanggal_lahir, foto_profil_url,
      kelurahan, kabupaten_kota, tarif_per_jam, pengalaman_tahun,
      listing_active, registration_source, registration_status, registered_by, registered_at
    ) values (
      v_name, btrim(p_worker ->> 'kategori_utama'), btrim(p_worker ->> 'kecamatan'), v_daily, v_phone,
      false, true, v_bio, case when v_years is not null then v_years || ' tahun' end,
      v_skills, nullif(btrim(p_portfolios -> 0 ->> 'title'), ''), v_slug,
      nullif(btrim(p_worker ->> 'nama_panggilan'), ''), v_gender, v_birth,
      case when p_profile_path is not null then p_public_base || '/' || p_profile_path end,
      btrim(p_worker ->> 'kelurahan'), btrim(p_worker ->> 'kabupaten_kota'), v_hourly, v_years,
      false, 'self', 'pending', v_caller, now()
    ) on conflict (slug) do nothing returning id into v_worker_id;
    exit when v_worker_id is not null;
    v_suffix := v_suffix + 1;
    v_slug := v_base_slug || '-' || v_suffix;
  end loop;

  insert into public.worker_skills (worker_id, skill)
    select v_worker_id, unnest(v_skills);
  for v_item in select value from jsonb_array_elements(p_portfolios) loop
    v_position := v_position + 1;
    v_title := btrim(v_item ->> 'title');
    v_path := v_item ->> 'path';
    if coalesce(char_length(v_title), 0) not between 1 and 120 or v_path is null
      or v_path !~ ('^' || p_upload_folder || '/portofolio-' || v_position || '\.(jpg|png|webp)$')
      or not exists (select 1 from storage.objects where bucket_id = 'worker-public-media' and name = v_path)
    then raise exception 'Invalid portfolio item' using errcode = '22023'; end if;
    insert into public.worker_portfolios (worker_id, position, title, media_url)
      values (v_worker_id, v_position, v_title, p_public_base || '/' || v_path);
  end loop;

  insert into public.worker_verifications
    (worker_id, foto_ktp_path, izin_sebar_nomor, recorded_by, consent_path, consent_version, consent_recorded_at)
    values (v_worker_id, p_ktp_path, true, v_caller, p_consent_path, p_consent_version, now());

  perform public.notify_event(null, 'admin', 'registration_submitted',
    'Pendaftaran pekerja baru',
    'Pendaftaran ' || v_name || ' menunggu verifikasi admin.',
    '/admin');
  return v_slug;
end;
$$;
revoke all on function public.submit_worker_registration(jsonb, text, text, text, jsonb, text, text, text)
  from public, anon;
grant execute on function public.submit_worker_registration(jsonb, text, text, text, jsonb, text, text, text)
  to authenticated;

notify pgrst, 'reload schema';
commit;