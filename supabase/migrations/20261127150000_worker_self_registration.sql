-- Fase 2: pendaftaran mandiri pekerja (jalur /daftar-pekerja) + antrean verifikasi admin.
-- Jalur admin (/admin/input-pekerja) TIDAK berubah. Keduanya berakhir di direktori yang
-- sama setelah disetujui. File ini hanya ditambahkan ke repo; terapkan ke database live
-- lewat Supabase SQL Editor (proyek dwpasfqouausborhsdpd).
begin;

-- Jejak pendaftaran di tabel workers (baris lama = admin/approved).
alter table public.workers
  add column if not exists registration_source text not null default 'admin',
  add column if not exists registration_status text not null default 'approved',
  add column if not exists registered_by uuid references auth.users(id) on delete set null,
  add column if not exists registered_at timestamptz not null default now(),
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists registration_note text;
do $$ begin
  alter table public.workers add constraint workers_registration_source_check
    check (registration_source in ('admin', 'self'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.workers add constraint workers_registration_status_check
    check (registration_status in ('pending', 'approved', 'rejected'));
exception when duplicate_object then null; end $$;

-- Upload mandiri: pengguna terautentikasi boleh mengunggah ke folder miliknya sendiri
-- (folder pertama = uid mereka). Kebijakan admin yang sudah ada tetap berlaku.
-- Baca KTP/persetujuan TETAP hanya admin (kebijakan baca tidak diubah).
drop policy if exists worker_self_media_upload on storage.objects;
create policy worker_self_media_upload on storage.objects for insert to authenticated
  with check (bucket_id in ('worker-public-media', 'worker-private-ktp')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists worker_self_media_cleanup on storage.objects;
create policy worker_self_media_cleanup on storage.objects for delete to authenticated
  using (bucket_id in ('worker-public-media', 'worker-private-ktp')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists worker_self_consent_upload on storage.objects;
create policy worker_self_consent_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'worker-private-consent'
    and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists worker_self_consent_cleanup on storage.objects;
create policy worker_self_consent_cleanup on storage.objects for delete to authenticated
  using (bucket_id = 'worker-private-consent'
    and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Tabel notifikasi dalam aplikasi (dipakai Fase 2 & 4). Pengiriman email sungguhan
-- membutuhkan provider terpisah; tabel ini adalah antrean + arsip yang tampil di dashboard.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid references auth.users(id) on delete cascade,
  recipient_role text,
  event text not null,
  title text not null,
  body text not null default '',
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  check (recipient_user_id is not null or recipient_role is not null)
);
alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
grant select on public.notifications to authenticated;
drop policy if exists notifications_read_own on public.notifications;
create policy notifications_read_own on public.notifications for select to authenticated
  using (recipient_user_id = (select auth.uid())
    or (recipient_role = 'admin'
      and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));

create or replace function public.notify_event(
  p_recipient_user_id uuid, p_recipient_role text, p_event text,
  p_title text, p_body text, p_link text
) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (recipient_user_id, recipient_role, event, title, body, link)
    values (p_recipient_user_id, p_recipient_role, p_event, p_title, p_body, p_link);
end;
$$;
revoke all on function public.notify_event(uuid, text, text, text, text, text)
  from public, anon, authenticated;

-- RPC publik: pekerja mendaftarkan dirinya sendiri. Profil dibuat dengan
-- listing_active=false + registration_status='pending' sehingga TIDAK tampil di
-- direktori sebelum admin menyetujui. KTP/persetujuan tercatat tapi tetap privat.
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

-- Antrean admin: daftar pendaftaran mandiri yang masih menunggu verifikasi.
create or replace function public.admin_list_pending_registrations()
returns table(worker_id bigint, nama text, kategori text, kecamatan text, tarif_harian integer,
  no_wa text, foto_profil_url text, registered_email text, registered_at timestamptz,
  consent_recorded_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  perform worker_intake_private.assert_admin();
  return query select w.id, w.nama, w.kategori, w.kecamatan, w.tarif_harian, w.no_wa,
    w.foto_profil_url, u.email::text, w.registered_at, v.consent_recorded_at
    from public.workers w
    left join public.worker_verifications v on v.worker_id = w.id
    left join auth.users u on u.id = w.registered_by
    where w.registration_status = 'pending'
    order by w.registered_at desc;
end;
$$;
revoke all on function public.admin_list_pending_registrations() from public, anon;
grant execute on function public.admin_list_pending_registrations() to authenticated;

-- Peninjauan admin: setujui (tayang) atau tolak pendaftaran mandiri.
-- Catatan: admin_publish_worker_with_consent tidak bisa dipakai di sini karena
-- attach_consent mengharuskan file persetujuan berada di folder admin; pada jalur
-- mandiri, file diunggah pendaftar ke foldernya sendiri, jadi persetujuan diperiksa
-- langsung dari worker_verifications dan listing diaktifkan di sini.
create or replace function public.admin_review_worker_registration(
  p_worker_id bigint, p_approved boolean, p_note text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_status text; v_registered_by uuid; v_nama text; v_consent timestamptz; v_withdrawn timestamptz;
begin
  perform worker_intake_private.assert_admin();
  select w.registration_status, w.registered_by, w.nama, v.consent_recorded_at, v.consent_withdrawn_at
    into v_status, v_registered_by, v_nama, v_consent, v_withdrawn
    from public.workers w left join public.worker_verifications v on v.worker_id = w.id
    where w.id = p_worker_id for update of w;
  if not found then raise exception 'Worker not found' using errcode = 'P0002'; end if;
  if v_status is distinct from 'pending' then
    raise exception 'Registration is not pending' using errcode = '22023';
  end if;
  if p_approved then
    if v_consent is null or v_withdrawn is not null then
      raise exception 'Signed consent is required before approval' using errcode = '22023';
    end if;
    update public.workers set listing_active = true, registration_status = 'approved',
      reviewed_at = now(), reviewed_by = auth.uid(),
      registration_note = nullif(btrim(p_note), '')
      where id = p_worker_id;
    if v_registered_by is not null then
      perform public.notify_event(v_registered_by, null, 'registration_approved',
        'Pendaftaran disetujui',
        'Profil ' || v_nama || ' sudah tampil di direktori RewangOS.',
        '/pekerja');
    end if;
  else
    update public.workers set registration_status = 'rejected',
      reviewed_at = now(), reviewed_by = auth.uid(),
      registration_note = nullif(btrim(p_note), '')
      where id = p_worker_id;
    if v_registered_by is not null then
      perform public.notify_event(v_registered_by, null, 'registration_rejected',
        'Pendaftaran belum disetujui',
        'Pendaftaran profil ' || v_nama || ' belum disetujui admin.'
          || case when nullif(btrim(p_note), '') is not null
            then ' Catatan admin: ' || btrim(p_note) else '' end,
        '/daftar-pekerja');
    end if;
  end if;
end;
$$;
revoke all on function public.admin_review_worker_registration(bigint, boolean, text)
  from public, anon;
grant execute on function public.admin_review_worker_registration(bigint, boolean, text)
  to authenticated;

notify pgrst, 'reload schema';
commit;
