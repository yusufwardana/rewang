begin;

-- Login OTP WhatsApp (FlowKirim) — rencana 2026-12-04.
-- Kode OTP di-generate aplikasi, dikirim via FlowKirim, diverifikasi server-side
-- oleh Edge Function (request-otp / verify-otp). Tabel OTP hanya bisa diakses
-- service_role: RLS aktif tanpa policy, jadi anon/authenticated tidak bisa
-- membaca atau menulis langsung. Nomor disimpan dalam format kanonis 62...
-- (tanpa tanda +, contoh 6281212345678).

create table if not exists public.otp_codes (
  id uuid primary key default gen_random_uuid(),
  phone text not null check (phone ~ '^62[0-9]{9,13}$'),
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0),
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists otp_codes_phone_created_idx
  on public.otp_codes (phone, created_at desc);

-- Pemetaan nomor WA terverifikasi ke akun Supabase Auth. Dipakai verify-otp
-- untuk masuk ke akun yang sudah ada (bukan membuat akun baru). Satu nomor
-- hanya tertaut ke satu akun.
create table if not exists public.user_phones (
  user_id uuid not null references auth.users (id) on delete cascade,
  phone text not null check (phone ~ '^62[0-9]{9,13}$'),
  verified_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (user_id, phone),
  unique (phone)
);

alter table public.otp_codes enable row level security;
alter table public.user_phones enable row level security;
-- Sengaja tanpa policy: hanya service_role (Edge Function) yang bisa akses.

-- Cari akun dari nomor WA: user_phones dulu, lalu pekerja (no_wa di tabel
-- workers, dinormalisasi lewat worker_intake_private.local_phone) yang
-- sudah tertaut lewat worker_accounts. Dipakai verify-otp (service_role).
create or replace function public.resolve_user_by_phone(p_phone text)
returns uuid
language sql security definer set search_path = '' as $$
  select up.user_id
  from public.user_phones up
  where up.phone = p_phone
  union all
  select a.user_id
  from public.workers w
  join public.worker_accounts a on a.worker_id = w.id
  where regexp_replace(
    worker_intake_private.local_phone(w.no_wa), '^0', '62'
  ) = p_phone
  limit 1;
$$;
revoke all on function public.resolve_user_by_phone(text) from public, anon, authenticated;
grant execute on function public.resolve_user_by_phone(text) to service_role;

notify pgrst, 'reload schema';
commit;
