-- Perbaikan: persetujuan pendaftaran worker kini menandai is_verified = true.
-- Sebelumnya admin_review_worker_registration hanya set listing_active = true
-- dan registration_status = 'approved' -- worker yang disetujui tidak pernah
-- tampil di direktori publik (view + aplikasi memfilter is_verified), padahal
-- banner admin mengklaim "sudah tampil di direktori". Ditemukan lewat uji E2E
-- 29 Nov 2026 (TES Worker E2E disetujui 08:25 tapi tak tampil publik).
-- CREATE OR REPLACE, signature sama (tanpa DROP). Aman diulang.
-- Perbaikan data untuk worker yang sudah disetujui sebelum migrasi ini (hanya
-- TES Worker E2E, id 18) dilakukan terpisah via UPDATE sekali jalan, bukan di sini.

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
    update public.workers set listing_active = true, is_verified = true, registration_status = 'approved',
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
