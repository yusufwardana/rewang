-- Sistem peran permanen (dikunci founder 28 Nov 2026): peran dipilih saat daftar
-- dan TIDAK bisa diubah dari UI. Worker boleh daftar sendiri atau didaftarkan admin;
-- buyer tidak bisa menjadi worker. File ini hanya ditambahkan ke repo; terapkan ke
-- database live lewat Supabase SQL Editor (proyek dwpasfqouausborhsdpd).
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

-- RPC: apakah email akun ini punya undangan worker yang masih berlaku?
create or replace function public.has_pending_worker_invite()
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_email text;
begin
  if auth.uid() is null then return false; end if;
  select lower(email) into v_email from auth.users where id = auth.uid();
  if v_email is null then return false; end if;
  return exists (
    select 1 from public.worker_invites i
    where i.email = v_email and i.accepted_at is null and i.expires_at > now()
  );
end;
$$;
revoke all on function public.has_pending_worker_invite() from public, anon;
grant execute on function public.has_pending_worker_invite() to authenticated;

-- Penegakan peran: admin_invite_worker menolak mengundang akun buyer.
-- Definisi lengkap disalin dari supabase/migrations/20261115122046_role_dashboards.sql
-- dengan satu tambahan: pemeriksaan peran email yang diundang.
create or replace function public.admin_invite_worker(p_worker_id bigint, p_email text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_admin uuid := auth.uid(); v_email text := lower(trim(p_email));
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') <> 'admin' then
    raise exception 'Admin role required' using errcode='42501';
  end if;
  if v_admin is null then raise exception 'Authentication required'; end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\\.[^[:space:]@]+$' then
    raise exception 'Valid email required' using errcode='22023';
  end if;
  if exists (
    select 1 from public.profiles p join auth.users u on u.id = p.user_id
    where lower(u.email) = v_email and p.role = 'buyer'
  ) then
    raise exception 'Akun ini terdaftar sebagai pencari kerja dan tidak bisa menjadi pekerja.' using errcode='22023';
  end if;
  perform 1 from public.workers where id=p_worker_id and listing_active for update;
  if not found then raise exception 'Worker profile must be active'; end if;
  if not exists (
    select 1 from public.worker_verifications v
    where v.worker_id=p_worker_id and v.consent_recorded_at is not null
      and v.consent_withdrawn_at is null
  ) then raise exception 'Active worker consent required'; end if;
  if exists (select 1 from public.worker_accounts where worker_id=p_worker_id and user_id is not null) then
    raise exception 'Worker already has an account';
  end if;
  if exists (
    select 1 from public.worker_accounts a join auth.users u on u.id=a.user_id
    where lower(u.email)=v_email and a.worker_id<>p_worker_id
  ) or exists (
    select 1 from public.worker_invites i
    where i.email=v_email and i.worker_id<>p_worker_id
      and i.accepted_at is null and i.expires_at>now()
  ) then raise exception 'Email is already linked or invited to another worker'; end if;

  update public.worker_invites set email=v_email,invited_by=v_admin,
    created_at=now(),expires_at=now()+interval '7 days'
    where worker_id=p_worker_id and accepted_at is null;
  if not found then
    insert into public.worker_invites(worker_id,email,invited_by)
      values(p_worker_id,v_email,v_admin);
  end if;
end;
$$;
revoke all on function public.admin_invite_worker(bigint,text) from public, anon;
grant execute on function public.admin_invite_worker(bigint,text) to authenticated;

-- Penegakan peran: accept_worker_invite menolak akun buyer, lalu mencatat peran
-- 'worker' untuk akun yang berhasil ditautkan (bila belum punya baris peran).
-- Definisi lengkap disalin dari supabase/migrations/20261115122046_role_dashboards.sql.
create or replace function public.accept_worker_invite()
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid(); v_email text; v_worker_id bigint; v_linked bigint;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select lower(email) into v_email from auth.users
    where id=v_user and email_confirmed_at is not null;
  if v_email is null then raise exception 'Verify this email address first' using errcode='42501'; end if;
  if exists (
    select 1 from public.profiles p
    where p.user_id = v_user and p.role = 'buyer'
  ) then
    raise exception 'Akun ini terdaftar sebagai pencari kerja dan tidak bisa menjadi pekerja.' using errcode='22023';
  end if;

  select i.worker_id into v_worker_id from public.worker_invites i
    join public.workers w on w.id=i.worker_id and w.listing_active
    join public.worker_verifications v on v.worker_id=w.id
      and v.consent_recorded_at is not null and v.consent_withdrawn_at is null
    where i.email=v_email and i.accepted_at is null and i.expires_at>now()
    order by i.created_at desc limit 1 for update of i;
  if v_worker_id is null then raise exception 'No valid worker invitation for this email'; end if;

  insert into public.worker_accounts(worker_id,user_id) values(v_worker_id,v_user)
    on conflict(worker_id) do update set user_id=excluded.user_id
      where public.worker_accounts.user_id is null or public.worker_accounts.user_id=excluded.user_id
    returning worker_id into v_linked;
  if v_linked is null then raise exception 'Worker profile is already linked to another account'; end if;
  insert into public.profiles (user_id, role) values (v_user, 'worker')
    on conflict (user_id) do nothing;
  update public.worker_invites set accepted_at=now()
    where worker_id=v_worker_id and email=v_email and accepted_at is null;
  return v_worker_id;
end;
$$;
revoke all on function public.accept_worker_invite() from public, anon;
grant execute on function public.accept_worker_invite() to authenticated;

-- Penegakan peran: submit_worker_registration hanya untuk akun pekerja.
-- Definisi lengkap disalin dari supabase/migrations/20261127150000_worker_self_registration.sql
-- dengan satu tambahan: pemeriksaan peran pemanggil setelah verifikasi email.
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
  if not exists (select 1 from public.profiles p
    where p.user_id = v_caller and p.role = 'worker')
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
    or p_consent_path !~ ('^' || v_caller::text || '/[0-9a-f-]{36}/persetujuan\\.(pdf|jpg|png|webp)$')
    or p_public_base is null or p_public_base !~ '^https?://[a-zA-Z0-9.:-]+/storage/v1/object/public/worker-public-media$'
  then raise exception 'Invalid worker media or skills' using errcode = '22023'; end if;

  select coalesce(array_agg(distinct btrim(skill)), '{}'::text[]) into v_skills
    from jsonb_array_elements_text(p_worker -> 'keahlian') as skill
    where char_length(btrim(skill)) between 1 and 100;

  if p_profile_path is not null and (p_profile_path !~ ('^' || p_upload_folder || '/profil\\.(jpg|png|webp)$')
    or not exists (select 1 from storage.objects where bucket_id = 'worker-public-media' and name = p_profile_path))
  then raise exception 'Invalid profile photo' using errcode = '22023'; end if;
  if p_ktp_path is not null and (p_ktp_path !~ ('^' || p_upload_folder || '/ktp\\.(jpg|png|webp)$')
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
      or v_path !~ ('^' || p_upload_folder || '/portofolio-' || v_position || '\\.(jpg|png|webp)$')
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

-- Penegakan peran: worker_request_profile_change hanya untuk akun pekerja.
-- Definisi lengkap disalin dari supabase/migrations/20261128113000_phase3_profile_change_requests.sql
-- dengan satu tambahan: pemeriksaan peran pemanggil setelah pemeriksaan penautan akun.
create or replace function public.worker_request_profile_change(
  p_worker_id bigint, p_changes jsonb
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_caller uuid := auth.uid();
  v_linked bigint;
  v_nama text; v_kategori text; v_kecamatan text; v_kelurahan text;
  v_tarif integer; v_deskripsi text;
  v_key text; v_value text; v_tarif_new integer;
  v_clean jsonb := '{}'::jsonb;
  v_request_id uuid;
begin
  if v_caller is null then raise exception 'Authentication required'; end if;
  select a.worker_id into v_linked from public.worker_accounts a where a.user_id = v_caller;
  if v_linked is null or v_linked <> p_worker_id then
    raise exception 'Worker account is not linked' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p
    where p.user_id = v_caller and p.role = 'worker')
  then raise exception 'Hanya akun pekerja yang bisa mengajukan perubahan profil.' using errcode = '42501'; end if;
  if jsonb_typeof(p_changes) is distinct from 'object' then
    raise exception 'Invalid changes' using errcode = '22023';
  end if;
  select w.nama, w.kategori, w.kecamatan, w.kelurahan, w.tarif_harian, w.deskripsi
    into v_nama, v_kategori, v_kecamatan, v_kelurahan, v_tarif, v_deskripsi
    from public.workers w where w.id = p_worker_id;
  if not found then raise exception 'Worker not found' using errcode = 'P0002'; end if;
  for v_key, v_value in select key, value from jsonb_each_text(p_changes) loop
    if v_key = 'nama' then
      v_value := btrim(v_value);
      if char_length(v_value) not between 1 and 120 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_nama then v_clean := v_clean || jsonb_build_object('nama', v_value); end if;
    elsif v_key = 'kategori' then
      v_value := btrim(v_value);
      if char_length(v_value) not between 1 and 100 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_kategori then v_clean := v_clean || jsonb_build_object('kategori', v_value); end if;
    elsif v_key = 'kecamatan' then
      v_value := btrim(v_value);
      if char_length(v_value) not between 1 and 100 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_kecamatan then v_clean := v_clean || jsonb_build_object('kecamatan', v_value); end if;
    elsif v_key = 'kelurahan' then
      v_value := btrim(v_value);
      if char_length(v_value) not between 1 and 100 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_kelurahan then v_clean := v_clean || jsonb_build_object('kelurahan', v_value); end if;
    elsif v_key = 'tarif_harian' then
      if v_value !~ '^[0-9]+$' then raise exception 'Invalid changes' using errcode = '22023'; end if;
      v_tarif_new := v_value::integer;
      if v_tarif_new < 1 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_tarif_new is distinct from v_tarif then v_clean := v_clean || jsonb_build_object('tarif_harian', v_tarif_new); end if;
    elsif v_key = 'deskripsi' then
      v_value := nullif(btrim(v_value), '');
      if char_length(v_value) > 200 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_deskripsi then v_clean := v_clean || jsonb_build_object('deskripsi', v_value); end if;
    else
      raise exception 'Invalid changes' using errcode = '22023';
    end if;
  end loop;
  if v_clean = '{}'::jsonb then raise exception 'No changes requested' using errcode = '22023'; end if;
  if exists (select 1 from public.worker_change_requests r
    where r.worker_id = p_worker_id and r.status = 'pending') then
    raise exception 'Change request already pending' using errcode = '22023';
  end if;
  insert into public.worker_change_requests (worker_id, requested_by, changes)
    values (p_worker_id, v_caller, v_clean) returning id into v_request_id;
  perform public.notify_event(null, 'admin', 'profile_change_requested',
    'Permintaan perubahan profil',
    'Permintaan perubahan profil ' || v_nama || ' menunggu persetujuan admin.',
    '/admin');
  return v_request_id;
end;
$$;
revoke all on function public.worker_request_profile_change(bigint, jsonb) from public, anon;
grant execute on function public.worker_request_profile_change(bigint, jsonb) to authenticated;

notify pgrst, 'reload schema';
commit;