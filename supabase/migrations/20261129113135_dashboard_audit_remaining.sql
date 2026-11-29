begin;

-- Keep the worker's existing district paired with its municipality. The extra
-- result column is appended so older clients can ignore it safely.
drop function if exists public.worker_dashboard();
create function public.worker_dashboard()
returns table(
  worker_id bigint, nama text, kategori text, kecamatan text, kelurahan text,
  tarif_harian integer, foto_profil_url text, deskripsi text,
  pengalaman_tahun integer, keahlian text[], portofolio text,
  is_verified boolean, is_available boolean, listing_active boolean,
  consent_recorded_at timestamptz, consent_withdrawn_at timestamptz,
  contact_opens bigint, opens_last_30_days bigint, kabupaten_kota text
)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists (
    select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null
  ) then raise exception 'Verified email required' using errcode = '42501'; end if;

  return query
    select w.id, w.nama, w.kategori, w.kecamatan, w.kelurahan, w.tarif_harian,
      w.foto_profil_url, w.deskripsi, w.pengalaman_tahun, w.keahlian, w.portofolio,
      w.is_verified, w.is_available, w.listing_active,
      v.consent_recorded_at, v.consent_withdrawn_at,
      count(uc.id)::bigint,
      count(uc.id) filter (where uc.unlocked_at >= now() - interval '30 days')::bigint,
      w.kabupaten_kota
    from public.worker_accounts a
    join public.workers w on w.id = a.worker_id
    left join public.worker_verifications v on v.worker_id = w.id
    left join public.unlocked_contacts uc on uc.worker_id = w.id
    where a.user_id = auth.uid()
    group by w.id, w.kabupaten_kota, v.consent_recorded_at, v.consent_withdrawn_at;
end;
$$;
revoke all on function public.worker_dashboard() from public, anon;
grant execute on function public.worker_dashboard() to authenticated;

-- Add the current municipality to the admin's before/after profile comparison.
drop function if exists public.admin_list_pending_change_requests();
create function public.admin_list_pending_change_requests()
returns table(
  request_id uuid, worker_id bigint, nama text, kategori text, kecamatan text,
  kelurahan text, tarif_harian integer, deskripsi text, requested_by_email text,
  changes jsonb, created_at timestamptz, kabupaten_kota text
)
language plpgsql security definer set search_path = '' as $$
begin
  perform worker_intake_private.assert_admin();
  return query
    select r.id, w.id, w.nama, w.kategori, w.kecamatan, w.kelurahan,
      w.tarif_harian, w.deskripsi, u.email::text, r.changes, r.created_at,
      w.kabupaten_kota
    from public.worker_change_requests r
    join public.workers w on w.id = r.worker_id
    left join auth.users u on u.id = r.requested_by
    where r.status = 'pending'
    order by r.created_at desc;
end;
$$;
revoke all on function public.admin_list_pending_change_requests() from public, anon;
grant execute on function public.admin_list_pending_change_requests() to authenticated;

-- Expose registration document paths only through an admin-checked RPC. The
-- private storage bucket still enforces its own admin-only read policy.
create or replace function public.admin_registration_document_paths(p_worker_id bigint)
returns table(consent_path text, foto_ktp_path text)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Admin role required' using errcode = '42501';
  end if;

  return query
    select v.consent_path, v.foto_ktp_path
    from public.workers w
    left join public.worker_verifications v on v.worker_id = w.id
    where w.id = p_worker_id
      and w.registration_source = 'self'
      and w.registration_status = 'pending';
end;
$$;
revoke all on function public.admin_registration_document_paths(bigint) from public, anon;
grant execute on function public.admin_registration_document_paths(bigint) to authenticated;

-- Summary totals cover all buyer rows, while the UI pages the underlying lists.
create or replace function public.buyer_dashboard_summary()
returns table(
  paid_revenue bigint, paid_orders bigint, contact_opens bigint, pending_reports bigint
)
language sql stable security invoker set search_path = '' as $$
  select
    coalesce(sum(p.harga_total) filter (where p.status = 'paid'), 0)::bigint,
    count(*) filter (where p.status = 'paid')::bigint,
    (select count(*)::bigint from public.unlocked_contacts uc where uc.buyer_id = auth.uid()),
    (select count(*)::bigint from public.buyer_reports br
      where br.buyer_id = auth.uid() and br.status = 'pending')
  from public.purchases p
  where p.buyer_id = auth.uid();
$$;
revoke all on function public.buyer_dashboard_summary() from public, anon;
grant execute on function public.buyer_dashboard_summary() to authenticated;

-- Admin transaction history is cursor-paginated without changing the old RPC.
create index if not exists idx_purchases_admin_cursor
  on public.purchases (created_at desc, order_id desc);

create or replace function public.admin_list_dashboard_purchases_page(
  p_after_created_at timestamptz default null,
  p_after_order_id text default null,
  p_limit integer default 26
)
returns table(
  order_id text, buyer_email text, jumlah_kredit_dibeli integer, harga_total integer,
  status text, payment_type text, paid_at timestamptz, created_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Admin role required' using errcode = '42501';
  end if;
  if (p_after_created_at is null) <> (p_after_order_id is null)
    or p_limit is null or p_limit < 1 or p_limit > 51 then
    raise exception 'Invalid cursor or page size' using errcode = '22023';
  end if;

  return query
    select p.order_id, b.email::text, p.jumlah_kredit_dibeli, p.harga_total,
      p.status, p.payment_type, p.paid_at, p.created_at
    from public.purchases p
    join public.buyers b on b.id = p.buyer_id
    where p_after_created_at is null
      or (p.created_at, p.order_id) < (p_after_created_at, p_after_order_id)
    order by p.created_at desc, p.order_id desc
    limit p_limit;
end;
$$;
revoke all on function public.admin_list_dashboard_purchases_page(timestamptz, text, integer)
  from public, anon;
grant execute on function public.admin_list_dashboard_purchases_page(timestamptz, text, integer)
  to authenticated;

notify pgrst, 'reload schema';
commit;
