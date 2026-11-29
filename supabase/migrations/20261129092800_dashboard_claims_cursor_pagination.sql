-- Antrean klaim admin dipisah dari riwayat agar pending lama tetap terlihat.
-- RPC lama admin_list_buyer_reports() tetap tersedia untuk klien lama.
-- SECURITY DEFINER diperlukan untuk join buyers/unlocked_contacts yang RLS-nya
-- hanya mengizinkan pemilik. Setiap panggilan tetap wajib memiliki role admin
-- dari app_metadata; metadata yang dapat diedit pengguna tidak dipercaya.

create index if not exists idx_buyer_reports_pending_cursor
  on public.buyer_reports (created_at asc, id asc)
  where status = 'pending';

create index if not exists idx_buyer_reports_history_cursor
  on public.buyer_reports (created_at desc, id desc)
  where status <> 'pending';

create or replace function public.admin_list_buyer_reports_page(
  p_view text default 'pending',
  p_after_created_at timestamptz default null,
  p_after_id uuid default null,
  p_limit integer default 26
)
returns table(
  id uuid, unlocked_id uuid, alasan text, bukti_chat text, status text,
  kredit_dikembalikan boolean, resolved_at timestamptz, created_at timestamptz,
  buyer_nama text, buyer_email text, buyer_no_wa text,
  worker_id bigint, worker_nama text, worker_kategori text, worker_kecamatan text,
  no_wa_terbuka text, unlocked_at timestamptz, garansi_sampai timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Admin role required' using errcode = '42501';
  end if;

  if p_view is null or p_view not in ('pending', 'history') then
    raise exception 'p_view must be pending or history' using errcode = '22023';
  end if;
  if (p_after_created_at is null) <> (p_after_id is null) then
    raise exception 'Cursor timestamp and id must both be supplied or both be null'
      using errcode = '22023';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 51 then
    raise exception 'p_limit must be between 1 and 51' using errcode = '22023';
  end if;

  -- Cabang terpisah menjaga predicate status sesuai dengan partial index.
  -- ID menjadi tie-breaker untuk laporan dengan waktu pembuatan yang sama.
  if p_view = 'pending' then
    return query
      select r.id, r.unlocked_id, r.alasan, r.bukti_chat, r.status,
        r.kredit_dikembalikan, r.resolved_at, r.created_at,
        b.nama, b.email, b.no_wa,
        w.id, w.nama, w.kategori, w.kecamatan,
        uc.no_wa_terbuka, uc.unlocked_at, uc.garansi_sampai
      from public.buyer_reports r
      join public.unlocked_contacts uc on uc.id = r.unlocked_id
      join public.buyers b on b.id = r.buyer_id
      join public.workers w on w.id = uc.worker_id
      where r.status = 'pending'
        and (p_after_created_at is null
          or (r.created_at, r.id) > (p_after_created_at, p_after_id))
      order by r.created_at asc, r.id asc
      limit p_limit;
  else
    return query
      select r.id, r.unlocked_id, r.alasan, r.bukti_chat, r.status,
        r.kredit_dikembalikan, r.resolved_at, r.created_at,
        b.nama, b.email, b.no_wa,
        w.id, w.nama, w.kategori, w.kecamatan,
        uc.no_wa_terbuka, uc.unlocked_at, uc.garansi_sampai
      from public.buyer_reports r
      join public.unlocked_contacts uc on uc.id = r.unlocked_id
      join public.buyers b on b.id = r.buyer_id
      join public.workers w on w.id = uc.worker_id
      where r.status <> 'pending'
        and (p_after_created_at is null
          or (r.created_at, r.id) < (p_after_created_at, p_after_id))
      order by r.created_at desc, r.id desc
      limit p_limit;
  end if;
end;
$$;

revoke all on function public.admin_list_buyer_reports_page(text, timestamptz, uuid, integer)
  from public, anon;
grant execute on function public.admin_list_buyer_reports_page(text, timestamptz, uuid, integer)
  to authenticated;

notify pgrst, 'reload schema';
