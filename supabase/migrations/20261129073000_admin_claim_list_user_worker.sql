-- Antrean klaim garansi admin: tampilkan user (pelapor) dan worker.
-- Sebelumnya admin membaca buyer_reports lewat PostgREST, yang hanya berisi
-- kolom laporan itu sendiri (alasan, tanggal, status) — tanpa nama user maupun
-- worker. RLS buyers/unlocked_contacts hanya mengizinkan pemiliknya membaca
-- barisnya sendiri, jadi join lewat PostgREST tidak bisa dipakai admin.
-- RPC SECURITY DEFINER ini (khusus admin) menggabungkan laporan + kontak yang
-- dibuka + buyers + workers. Semua referensi kolom dikualifikasi (r./uc./b./w.)
-- karena nama kolom hasil RETURNS TABLE bentrok dengan nama kolom tabel
-- (tanpa kualifikasi Postgres menolak dengan error 42702).

create or replace function public.admin_list_buyer_reports()
returns table(
  id uuid, unlocked_id uuid, alasan text, bukti_chat text, status text,
  kredit_dikembalikan boolean, resolved_at timestamptz, created_at timestamptz,
  buyer_nama text, buyer_email text, buyer_no_wa text,
  worker_id bigint, worker_nama text, worker_kategori text, worker_kecamatan text,
  no_wa_terbuka text, unlocked_at timestamptz, garansi_sampai timestamptz
) language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') <> 'admin' then
    raise exception 'Admin role required' using errcode='42501';
  end if;
  return query select r.id, r.unlocked_id, r.alasan, r.bukti_chat, r.status,
    r.kredit_dikembalikan, r.resolved_at, r.created_at,
    b.nama, b.email, b.no_wa,
    w.id, w.nama, w.kategori, w.kecamatan,
    uc.no_wa_terbuka, uc.unlocked_at, uc.garansi_sampai
    from public.buyer_reports r
    join public.unlocked_contacts uc on uc.id = r.unlocked_id
    join public.buyers b on b.id = r.buyer_id
    join public.workers w on w.id = uc.worker_id
    order by r.created_at desc limit 100;
end;
$$;

revoke all on function public.admin_list_buyer_reports() from public, anon;
grant execute on function public.admin_list_buyer_reports() to authenticated;
