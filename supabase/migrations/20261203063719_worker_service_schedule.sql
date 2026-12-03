begin;

alter table public.workers add column if not exists jadwal_layanan jsonb;

drop function if exists public.worker_dashboard();
create function public.worker_dashboard()
returns table(
  worker_id bigint, nama text, kategori text, kecamatan text, kelurahan text,
  tarif_harian integer, foto_profil_url text, deskripsi text,
  pengalaman_tahun integer, keahlian text[], portofolio text,
  is_verified boolean, is_available boolean, listing_active boolean,
  consent_recorded_at timestamptz, consent_withdrawn_at timestamptz,
  contact_opens bigint, opens_last_30_days bigint, kabupaten_kota text,
  jadwal_layanan jsonb
)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null) then
    raise exception 'Verified email required' using errcode = '42501';
  end if;
  return query
    select w.id,w.nama,w.kategori,w.kecamatan,w.kelurahan,
      w.tarif_harian,w.foto_profil_url,w.deskripsi,w.pengalaman_tahun,
      w.keahlian,w.portofolio,w.is_verified,w.is_available,w.listing_active,
      v.consent_recorded_at,v.consent_withdrawn_at,
      count(uc.id)::bigint,
      count(uc.id) filter (where uc.unlocked_at >= now() - interval '30 days')::bigint,
      w.kabupaten_kota,w.jadwal_layanan
    from public.worker_accounts a
    join public.workers w on w.id = a.worker_id
    left join public.worker_verifications v on v.worker_id = w.id
    left join public.unlocked_contacts uc on uc.worker_id = w.id
    where a.user_id = auth.uid()
    group by w.id,w.kabupaten_kota,v.consent_recorded_at,v.consent_withdrawn_at;
end;
$$;
revoke all on function public.worker_dashboard() from public,anon;
grant execute on function public.worker_dashboard() to authenticated;

create or replace function public.worker_request_profile_change(p_worker_id bigint,p_changes jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_caller uuid := auth.uid(); v_linked bigint;
  v_nama text; v_kategori text; v_kecamatan text; v_kelurahan text;
  v_tarif integer; v_deskripsi text; v_kabupaten_kota text; v_jadwal_layanan jsonb;
  v_key text; v_value text; v_tarif_new integer; v_item jsonb;
  v_schedule jsonb; v_schedule_day jsonb; v_day_number integer; v_closed boolean; v_key_count integer;
  v_clean jsonb := '{}'::jsonb; v_request_id uuid;
begin
  if v_caller is null then raise exception 'Authentication required'; end if;
  select a.worker_id into v_linked from public.worker_accounts a where a.user_id = v_caller;
  if v_linked is null or v_linked <> p_worker_id then raise exception 'Worker account is not linked' using errcode = '42501'; end if;
  if jsonb_typeof(p_changes) is distinct from 'object' then raise exception 'Invalid changes' using errcode = '22023'; end if;
  select w.nama,w.kategori,w.kecamatan,w.kelurahan,w.tarif_harian,w.deskripsi,w.kabupaten_kota,w.jadwal_layanan
    into v_nama,v_kategori,v_kecamatan,v_kelurahan,v_tarif,v_deskripsi,v_kabupaten_kota,v_jadwal_layanan
    from public.workers w where w.id = p_worker_id;
  if not found then raise exception 'Worker not found' using errcode = 'P0002'; end if;

  for v_key,v_item in select key,value from jsonb_each(p_changes) loop
    v_value := v_item #>> '{}';
    if v_key = 'nama' then
      v_value := btrim(v_value);
      if char_length(v_value) not between 1 and 120 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_nama then v_clean := v_clean || jsonb_build_object('nama',v_value); end if;
    elsif v_key = 'kategori' then
      v_value := btrim(v_value);
      if char_length(v_value) not between 1 and 100 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_kategori then v_clean := v_clean || jsonb_build_object('kategori',v_value); end if;
    elsif v_key = 'kecamatan' then
      v_value := btrim(v_value);
      if char_length(v_value) not between 1 and 100 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_kecamatan then v_clean := v_clean || jsonb_build_object('kecamatan',v_value); end if;
    elsif v_key = 'kabupaten_kota' then
      v_value := btrim(v_value);
      if char_length(v_value) not between 1 and 100 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_kabupaten_kota then v_clean := v_clean || jsonb_build_object('kabupaten_kota',v_value); end if;
    elsif v_key = 'kelurahan' then
      v_value := btrim(v_value);
      if char_length(v_value) not between 1 and 100 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_kelurahan then v_clean := v_clean || jsonb_build_object('kelurahan',v_value); end if;
    elsif v_key = 'tarif_harian' then
      if v_value !~ '^[0-9]+$' then raise exception 'Invalid changes' using errcode = '22023'; end if;
      v_tarif_new := v_value::integer;
      if v_tarif_new < 1 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_tarif_new is distinct from v_tarif then v_clean := v_clean || jsonb_build_object('tarif_harian',v_tarif_new); end if;
    elsif v_key = 'deskripsi' then
      v_value := nullif(btrim(v_value),'');
      if char_length(v_value) > 200 then raise exception 'Invalid changes' using errcode = '22023'; end if;
      if v_value is distinct from v_deskripsi then v_clean := v_clean || jsonb_build_object('deskripsi',v_value); end if;
    elsif v_key = 'jadwal_layanan' then
      v_schedule := v_item;
      if v_schedule <> 'null'::jsonb then
        if jsonb_typeof(v_schedule) is distinct from 'object'
          or v_schedule ->> 'timezone' is distinct from 'Asia/Jakarta'
          or jsonb_typeof(v_schedule -> 'days') is distinct from 'array'
          or jsonb_array_length(v_schedule -> 'days') <> 7 then
          raise exception 'Invalid service schedule' using errcode = '22023';
        end if;
        select count(*) into v_key_count from jsonb_object_keys(v_schedule);
        if v_key_count <> 2 then raise exception 'Invalid service schedule' using errcode = '22023'; end if;
        for v_schedule_day,v_day_number in
          select value,ordinality::integer from jsonb_array_elements(v_schedule -> 'days') with ordinality
        loop
          if jsonb_typeof(v_schedule_day) is distinct from 'object'
            or jsonb_typeof(v_schedule_day -> 'day') is distinct from 'number'
            or (v_schedule_day ->> 'day')::numeric <> v_day_number
            or jsonb_typeof(v_schedule_day -> 'closed') is distinct from 'boolean' then
            raise exception 'Invalid service schedule' using errcode = '22023';
          end if;
          select count(*) into v_key_count from jsonb_object_keys(v_schedule_day);
          if v_key_count <> 4 then raise exception 'Invalid service schedule' using errcode = '22023'; end if;
          v_closed := (v_schedule_day ->> 'closed')::boolean;
          if v_closed then
            if not (v_schedule_day ? 'start') or not (v_schedule_day ? 'end')
              or v_schedule_day -> 'start' <> 'null'::jsonb or v_schedule_day -> 'end' <> 'null'::jsonb then
              raise exception 'Invalid service schedule' using errcode = '22023';
            end if;
          elsif jsonb_typeof(v_schedule_day -> 'start') is distinct from 'string'
            or jsonb_typeof(v_schedule_day -> 'end') is distinct from 'string'
            or v_schedule_day ->> 'start' !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
            or v_schedule_day ->> 'end' !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
            or v_schedule_day ->> 'start' >= v_schedule_day ->> 'end' then
            raise exception 'Invalid service schedule' using errcode = '22023';
          end if;
        end loop;
      end if;
      if (v_schedule = 'null'::jsonb and v_jadwal_layanan is not null)
        or (v_schedule <> 'null'::jsonb and v_schedule is distinct from v_jadwal_layanan) then
        v_clean := v_clean || jsonb_build_object('jadwal_layanan',v_schedule);
      end if;
    else
      raise exception 'Invalid changes' using errcode = '22023';
    end if;
  end loop;
  if v_clean = '{}'::jsonb then raise exception 'No changes requested' using errcode = '22023'; end if;
  if exists (select 1 from public.worker_change_requests r where r.worker_id=p_worker_id and r.status='pending') then
    raise exception 'Change request already pending' using errcode = '22023';
  end if;
  insert into public.worker_change_requests(worker_id,requested_by,changes) values(p_worker_id,v_caller,v_clean) returning id into v_request_id;
  perform public.notify_event(null,'admin','profile_change_requested','Permintaan perubahan profil',
    'Permintaan perubahan profil ' || v_nama || ' menunggu persetujuan admin.','/admin');
  return v_request_id;
end;
$$;
revoke all on function public.worker_request_profile_change(bigint,jsonb) from public,anon;
grant execute on function public.worker_request_profile_change(bigint,jsonb) to authenticated;

create or replace function public.admin_review_change_request(p_request_id uuid,p_approved boolean,p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_worker_id bigint; v_changes jsonb; v_status text; v_nama text; v_account uuid; v_tarif integer;
begin
  perform worker_intake_private.assert_admin();
  select r.worker_id,r.changes,r.status,w.nama into v_worker_id,v_changes,v_status,v_nama
    from public.worker_change_requests r join public.workers w on w.id=r.worker_id
    where r.id=p_request_id for update of r;
  if not found then raise exception 'Change request not found' using errcode='P0002'; end if;
  if v_status is distinct from 'pending' then raise exception 'Change request is not pending' using errcode='22023'; end if;
  if p_approved then
    if v_changes ? 'tarif_harian' then
      v_tarif := (v_changes ->> 'tarif_harian')::integer;
      if v_tarif is null or v_tarif < 1 then raise exception 'Invalid changes' using errcode='22023'; end if;
    end if;
    update public.workers set
      nama=coalesce(nullif(btrim(v_changes ->> 'nama'),''),nama),
      kategori=coalesce(nullif(btrim(v_changes ->> 'kategori'),''),kategori),
      kecamatan=coalesce(nullif(btrim(v_changes ->> 'kecamatan'),''),kecamatan),
      kelurahan=coalesce(nullif(btrim(v_changes ->> 'kelurahan'),''),kelurahan),
      kabupaten_kota=coalesce(nullif(btrim(v_changes ->> 'kabupaten_kota'),''),kabupaten_kota),
      tarif_harian=coalesce(v_tarif,tarif_harian),
      deskripsi=case when v_changes ? 'deskripsi' then nullif(btrim(v_changes ->> 'deskripsi'),'') else deskripsi end,
      jadwal_layanan=case when v_changes ? 'jadwal_layanan'
        then case when jsonb_typeof(v_changes -> 'jadwal_layanan')='null' then null else v_changes -> 'jadwal_layanan' end
        else jadwal_layanan end
      where id=v_worker_id;
    update public.worker_change_requests set status='approved',reviewed_by=auth.uid(),reviewed_at=now(),
      review_note=nullif(btrim(p_note),'') where id=p_request_id;
    select a.user_id into v_account from public.worker_accounts a where a.worker_id=v_worker_id;
    if v_account is not null then
      perform public.notify_event(v_account,null,'profile_change_approved','Perubahan profil disetujui',
        'Perubahan profil ' || v_nama || ' disetujui admin dan sudah tampil di direktori.','/pekerja');
    end if;
  else
    update public.worker_change_requests set status='rejected',reviewed_by=auth.uid(),reviewed_at=now(),
      review_note=nullif(btrim(p_note),'') where id=p_request_id;
    select a.user_id into v_account from public.worker_accounts a where a.worker_id=v_worker_id;
    if v_account is not null then
      perform public.notify_event(v_account,null,'profile_change_rejected','Perubahan profil belum disetujui',
        'Perubahan profil ' || v_nama || ' belum disetujui admin.'
          || case when nullif(btrim(p_note),'') is not null then ' Catatan admin: ' || btrim(p_note) else '' end,'/pekerja');
    end if;
  end if;
end;
$$;
revoke all on function public.admin_review_change_request(uuid,boolean,text) from public,anon;
grant execute on function public.admin_review_change_request(uuid,boolean,text) to authenticated;

drop function if exists public.admin_list_pending_change_requests();
create function public.admin_list_pending_change_requests()
returns table(
  request_id uuid, worker_id bigint, nama text, kategori text, kecamatan text,
  kelurahan text, tarif_harian integer, deskripsi text, requested_by_email text,
  changes jsonb, created_at timestamptz, kabupaten_kota text, jadwal_layanan jsonb
)
language plpgsql security definer set search_path = '' as $$
begin
  perform worker_intake_private.assert_admin();
  return query
    select r.id,w.id,w.nama,w.kategori,w.kecamatan,w.kelurahan,w.tarif_harian,
      w.deskripsi,u.email::text,r.changes,r.created_at,w.kabupaten_kota,w.jadwal_layanan
    from public.worker_change_requests r
    join public.workers w on w.id=r.worker_id
    left join auth.users u on u.id=r.requested_by
    where r.status='pending'
    order by r.created_at desc;
end;
$$;
revoke all on function public.admin_list_pending_change_requests() from public,anon;
grant execute on function public.admin_list_pending_change_requests() to authenticated;

create or replace view public.workers_directory with (security_invoker=true) as
select w.id,w.nama,w.kategori,w.kecamatan,w.tarif_harian,w.is_verified,w.is_available,
  w.rating,w.total_job,w.deskripsi,w.pengalaman,w.keahlian,w.portofolio,w.reviews,
  w.foto_profil_url,w.jenis_kelamin,w.slug,count(uc.id)::bigint as contact_opens,w.jadwal_layanan
from public.workers w
left join public.unlocked_contacts uc on uc.worker_id=w.id
where w.is_verified is true
group by w.id;

grant select (jadwal_layanan) on public.workers to anon,authenticated;
grant select on public.workers_directory to anon,authenticated;
notify pgrst,'reload schema';
commit;
