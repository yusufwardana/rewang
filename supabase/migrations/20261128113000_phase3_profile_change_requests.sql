-- Fase 3 (sisa): pengajuan perubahan profil pekerja lewat antrean verifikasi admin.
-- Ketersediaan tetap instan (worker_set_availability tidak berubah). Perubahan data
-- profil TIDAK langsung mengubah baris workers — baru diterapkan setelah admin
-- menyetujui. File ini hanya ditambahkan ke repo; terapkan ke database live lewat
-- Supabase SQL Editor (proyek dwpasfqouausborhsdpd).
begin;

-- worker_dashboard() belum mengembalikan kelurahan; form pengajuan butuh nilai saat
-- ini. Return type berubah (satu kolom baru) sehingga fungsi harus di-drop lalu
-- dibuat ulang. Pemanggil lama tidak terpengaruh: kolom baru di akhir, sisanya sama.
drop function if exists public.worker_dashboard();
create or replace function public.worker_dashboard()
returns table(
  worker_id bigint, nama text, kategori text, kecamatan text, kelurahan text, tarif_harian integer,
  foto_profil_url text, deskripsi text, pengalaman_tahun integer, keahlian text[], portofolio text,
  is_verified boolean, is_available boolean, listing_active boolean,
  consent_recorded_at timestamptz, consent_withdrawn_at timestamptz,
  contact_opens bigint, opens_last_30_days bigint
) language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists (select 1 from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null) then
    raise exception 'Verified email required' using errcode='42501';
  end if;
  return query
    select w.id,w.nama,w.kategori,w.kecamatan,w.kelurahan,w.tarif_harian,w.foto_profil_url,w.deskripsi,
      w.pengalaman_tahun,w.keahlian,w.portofolio,w.is_verified,w.is_available,
      w.listing_active,v.consent_recorded_at,v.consent_withdrawn_at,
      count(uc.id)::bigint,
      count(uc.id) filter(where uc.unlocked_at>=now()-interval '30 days')::bigint
    from public.worker_accounts a
    join public.workers w on w.id=a.worker_id
    left join public.worker_verifications v on v.worker_id=w.id
    left join public.unlocked_contacts uc on uc.worker_id=w.id
    where a.user_id=auth.uid()
    group by w.id,w.kelurahan,v.consent_recorded_at,v.consent_withdrawn_at;
end;
$$;
revoke all on function public.worker_dashboard() from public, anon;
grant execute on function public.worker_dashboard() to authenticated;

-- Antrean perubahan profil: satu pengajuan aktif (pending) per pekerja.
create table if not exists public.worker_change_requests (
  id uuid primary key default gen_random_uuid(),
  worker_id bigint not null references public.workers(id) on delete cascade,
  requested_by uuid references auth.users(id) on delete set null,
  changes jsonb not null,
  status text not null default 'pending',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  check (status in ('pending', 'approved', 'rejected')),
  check (jsonb_typeof(changes) = 'object')
);
create index if not exists worker_change_requests_worker_status
  on public.worker_change_requests(worker_id, status);
create index if not exists worker_change_requests_created
  on public.worker_change_requests(created_at desc);
alter table public.worker_change_requests enable row level security;
revoke all on public.worker_change_requests from public, anon, authenticated;
-- Tanpa policy baca/tulis langsung: akses hanya lewat RPC security definer di bawah.

-- RPC pekerja: ajukan perubahan profil miliknya sendiri. Hanya field whitelist yang
-- diterima; field yang nilainya sama dengan data saat ini dibuang; bila tidak ada
-- perubahan tersisa, pengajuan ditolak. Satu antrean aktif per pekerja.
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

-- RPC pekerja: daftar pengajuan perubahan profil miliknya sendiri (riwayat + aktif).
create or replace function public.worker_my_change_requests()
returns table(
  request_id uuid, worker_id bigint, changes jsonb, status text,
  review_note text, created_at timestamptz, reviewed_at timestamptz
) language plpgsql security definer set search_path = '' as $$
declare v_worker_id bigint;
begin
  select a.worker_id into v_worker_id from public.worker_accounts a where a.user_id = auth.uid();
  if v_worker_id is null then return; end if;
  return query select r.id, r.worker_id, r.changes, r.status, r.review_note, r.created_at, r.reviewed_at
    from public.worker_change_requests r where r.worker_id = v_worker_id
    order by r.created_at desc limit 20;
end;
$$;
revoke all on function public.worker_my_change_requests() from public, anon;
grant execute on function public.worker_my_change_requests() to authenticated;

-- Antrean admin: daftar pengajuan perubahan profil yang masih menunggu persetujuan,
-- beserta nilai profil saat ini agar admin bisa membandingkan lama -> baru.
create or replace function public.admin_list_pending_change_requests()
returns table(
  request_id uuid, worker_id bigint, nama text, kategori text, kecamatan text,
  kelurahan text, tarif_harian integer, deskripsi text,
  requested_by_email text, changes jsonb, created_at timestamptz
) language plpgsql security definer set search_path = '' as $$
begin
  perform worker_intake_private.assert_admin();
  return query select r.id, w.id, w.nama, w.kategori, w.kecamatan, w.kelurahan,
    w.tarif_harian, w.deskripsi, u.email::text, r.changes, r.created_at
    from public.worker_change_requests r
    join public.workers w on w.id = r.worker_id
    left join auth.users u on u.id = r.requested_by
    where r.status = 'pending'
    order by r.created_at desc;
end;
$$;
revoke all on function public.admin_list_pending_change_requests() from public, anon;
grant execute on function public.admin_list_pending_change_requests() to authenticated;

-- Peninjauan admin: setujui (terapkan perubahan whitelist ke baris workers) atau
-- tolak (workers tidak berubah). Kolom sensitif (is_verified, listing_active, no_wa,
-- is_available, slug, dsb.) tidak pernah disentuh: update memakai daftar kolom eksplisit.
create or replace function public.admin_review_change_request(
  p_request_id uuid, p_approved boolean, p_note text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_worker_id bigint; v_changes jsonb; v_status text; v_nama text;
  v_account uuid; v_tarif integer;
begin
  perform worker_intake_private.assert_admin();
  select r.worker_id, r.changes, r.status, w.nama
    into v_worker_id, v_changes, v_status, v_nama
    from public.worker_change_requests r
    join public.workers w on w.id = r.worker_id
    where r.id = p_request_id for update of r;
  if not found then raise exception 'Change request not found' using errcode = 'P0002'; end if;
  if v_status is distinct from 'pending' then
    raise exception 'Change request is not pending' using errcode = '22023';
  end if;
  if p_approved then
    if v_changes ? 'tarif_harian' then
      v_tarif := (v_changes ->> 'tarif_harian')::integer;
      if v_tarif is null or v_tarif < 1 then raise exception 'Invalid changes' using errcode = '22023'; end if;
    end if;
    update public.workers set
      nama = coalesce(nullif(btrim(v_changes ->> 'nama'), ''), nama),
      kategori = coalesce(nullif(btrim(v_changes ->> 'kategori'), ''), kategori),
      kecamatan = coalesce(nullif(btrim(v_changes ->> 'kecamatan'), ''), kecamatan),
      kelurahan = coalesce(nullif(btrim(v_changes ->> 'kelurahan'), ''), kelurahan),
      tarif_harian = coalesce(v_tarif, tarif_harian),
      deskripsi = case when v_changes ? 'deskripsi'
        then nullif(btrim(v_changes ->> 'deskripsi'), '') else deskripsi end
      where id = v_worker_id;
    update public.worker_change_requests set status = 'approved',
      reviewed_by = auth.uid(), reviewed_at = now(),
      review_note = nullif(btrim(p_note), '')
      where id = p_request_id;
    select a.user_id into v_account from public.worker_accounts a where a.worker_id = v_worker_id;
    if v_account is not null then
      perform public.notify_event(v_account, null, 'profile_change_approved',
        'Perubahan profil disetujui',
        'Perubahan profil ' || v_nama || ' disetujui admin dan sudah tampil di direktori.',
        '/pekerja');
    end if;
  else
    update public.worker_change_requests set status = 'rejected',
      reviewed_by = auth.uid(), reviewed_at = now(),
      review_note = nullif(btrim(p_note), '')
      where id = p_request_id;
    select a.user_id into v_account from public.worker_accounts a where a.worker_id = v_worker_id;
    if v_account is not null then
      perform public.notify_event(v_account, null, 'profile_change_rejected',
        'Perubahan profil belum disetujui',
        'Perubahan profil ' || v_nama || ' belum disetujui admin.'
          || case when nullif(btrim(p_note), '') is not null
            then ' Catatan admin: ' || btrim(p_note) else '' end,
        '/pekerja');
    end if;
  end if;
end;
$$;
revoke all on function public.admin_review_change_request(uuid, boolean, text) from public, anon;
grant execute on function public.admin_review_change_request(uuid, boolean, text) to authenticated;

notify pgrst, 'reload schema';
commit;
