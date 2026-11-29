-- Perbaikan: pengajuan perubahan profil kini membawa kabupaten_kota.
-- Sebelumnya whitelist worker_request_profile_change hanya berisi nama, kategori,
-- kecamatan, kelurahan, tarif, deskripsi — jadi bila worker mengganti kecamatan
-- lewat form, kabupaten_kota di tabel workers tidak ikut berubah (basi).
-- File ini (BARU; bukan edit migrasi lama):
--   1. worker_request_profile_change: terima 'kabupaten_kota' (1-100 karakter,
--      hanya bila berbeda dari nilai saat ini), lalu simpan ke antrean changes.
--   2. admin_review_change_request: terapkan kabupaten_kota ke baris workers
--      saat admin menyetujui (daftar kolom eksplisit, kolom sensitif tetap
--      tidak tersentuh).
-- Kedua fungsi CREATE OR REPLACE dengan signature yang sama, jadi tidak perlu
-- DROP. UI (ProfileChangeForm) mengirim kabupaten_kota dari kabupaten yang
-- terpilih di form wilayah.

create or replace function public.worker_request_profile_change(
  p_worker_id bigint, p_changes jsonb
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_caller uuid := auth.uid();
  v_linked bigint;
  v_nama text; v_kategori text; v_kecamatan text; v_kelurahan text;
  v_tarif integer; v_deskripsi text; v_kabupaten_kota text;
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
  select w.nama, w.kategori, w.kecamatan, w.kelurahan, w.tarif_harian, w.deskripsi, w.kabupaten_kota
    into v_nama, v_kategori, v_kecamatan, v_kelurahan, v_tarif, v_deskripsi, v_kabupaten_kota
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
    elsif v_key = 'kabupaten_kota' then
      v_value := btrim(v_value);
      if char_length(v_value) not between 1 and 100 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_kabupaten_kota then v_clean := v_clean || jsonb_build_object('kabupaten_kota', v_value); end if;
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
      kabupaten_kota = coalesce(nullif(btrim(v_changes ->> 'kabupaten_kota'), ''), kabupaten_kota),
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
