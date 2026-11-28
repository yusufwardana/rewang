-- Fase 4: pengiriman email notifikasi via Resend (edge function
-- send-notification-email) + panel notifikasi di dashboard.
-- HANYA file: terapkan ke database live lewat Supabase SQL Editor
-- (proyek dwpasfqouausborhsdpd) setelah push. Edge function TIDAK ikut
-- migrasi; deploy lewat Dashboard -> Edge Functions.
begin;

-- Penanda pengiriman email di antrean notifikasi.
alter table public.notifications
  add column if not exists sent_at timestamptz,
  add column if not exists send_error text;
create index if not exists idx_notifications_unsent
  on public.notifications (created_at) where sent_at is null;

-- Klaim garansi: tulis notifikasi admin saat klaim baru masuk, dan notifikasi
-- pembeli saat status klaim berubah dari pending (disetujui / ditolak).
create or replace function public.notify_buyer_report_event()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_alasan text := case new.alasan
    when 'nomor_tidak_aktif' then 'Nomor tidak aktif'
    when 'pekerja_menolak' then 'Pekerja menolak dihubungi'
    when 'nomor_salah' then 'Nomor salah'
    else new.alasan end;
begin
  if tg_op = 'INSERT' then
    perform public.notify_event(null, 'admin', 'claim_submitted',
      'Klaim garansi baru',
      'Klaim garansi baru (' || v_alasan || ') menunggu ditinjau admin.',
      '/admin');
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status <> 'pending' then
    if new.status = 'approved' then
      perform public.notify_event(new.buyer_id, null, 'claim_resolved_approved',
        'Klaim garansi disetujui',
        'Klaim garansi Anda disetujui admin.' ||
          case when new.kredit_dikembalikan then ' 1 kredit dikembalikan ke saldo Anda.' else '' end,
        '/akun');
    elsif new.status = 'rejected' then
      perform public.notify_event(new.buyer_id, null, 'claim_resolved_rejected',
        'Klaim garansi ditolak',
        'Klaim garansi Anda (' || v_alasan || ') ditolak admin.',
        '/akun');
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists on_buyer_report_notify on public.buyer_reports;
create trigger on_buyer_report_notify after insert or update of status on public.buyer_reports
for each row execute function public.notify_buyer_report_event();

-- Daftar notifikasi milik pengguna yang login (terbaru dulu). Admin juga
-- melihat notifikasi yang ditujukan ke peran admin.
create or replace function public.list_notifications()
returns table(id uuid, event text, title text, body text, link text, is_read boolean, created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  return query select n.id, n.event, n.title, n.body, n.link, n.is_read, n.created_at
    from public.notifications n
    where n.recipient_user_id = auth.uid()
      or (n.recipient_role = 'admin'
        and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
    order by n.created_at desc
    limit 50;
end;
$$;
revoke all on function public.list_notifications() from public, anon;
grant execute on function public.list_notifications() to authenticated;

-- Tandai satu notifikasi sebagai dibaca (hanya pemilik / admin penerima).
create or replace function public.mark_notification_read(p_notification_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.notifications set is_read = true
    where id = p_notification_id
      and (recipient_user_id = auth.uid()
        or (recipient_role = 'admin'
          and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'));
  if not found then raise exception 'Notification not found' using errcode = 'P0002'; end if;
end;
$$;
revoke all on function public.mark_notification_read(uuid) from public, anon;
grant execute on function public.mark_notification_read(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
