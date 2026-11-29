-- Kategori pekerjaan terkelola admin (tab Kategori di dashboard admin).
-- Sebelumnya kategori hanya teks bebas di workers.kategori + daftar keras
-- 9 kategori di lib/worker-intake.ts. Tabel ini jadi sumber daftar resmi:
-- form input admin, form ubah profil worker, dan filter direktori.
-- Mengubah nama ikut mengubah pekerja di kategori itu; kategori yang masih
-- dipakai pekerja tidak bisa dinonaktifkan.
begin;

create table if not exists public.job_categories (
  id bigint generated always as identity primary key,
  nama text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint job_categories_nama_not_empty check (char_length(btrim(nama)) > 0)
);
create unique index if not exists job_categories_nama_unique
  on public.job_categories (nama);
create unique index if not exists job_categories_nama_ci_unique
  on public.job_categories (lower(btrim(nama)));

alter table public.job_categories enable row level security;
drop policy if exists job_categories_read_active on public.job_categories;
create policy job_categories_read_active on public.job_categories
  for select to anon, authenticated using (is_active);

insert into public.job_categories (nama) values
  ('IRT / Asisten Rumah Tangga'),
  ('Tukang Bangunan'),
  ('Tenaga Rewang Hajatan'),
  ('Sopir Harian'),
  ('Tukang Kebun'),
  ('Kuli Harian'),
  ('Baby Sitter'),
  ('Perawat Lansia'),
  ('Jasa Kebersihan')
on conflict do nothing;

create or replace function public.admin_list_job_categories()
returns table(id bigint, nama text, is_active boolean, worker_count bigint)
language plpgsql security definer set search_path = '' as $$
begin
  perform worker_intake_private.assert_admin();
  return query
    select c.id, c.nama, c.is_active,
      (select count(*) from public.workers w where w.kategori = c.nama)
    from public.job_categories c
    order by c.nama;
end;
$$;
revoke all on function public.admin_list_job_categories() from public, anon;
grant execute on function public.admin_list_job_categories() to authenticated;

create or replace function public.admin_create_job_category(p_nama text)
returns table(id bigint, nama text, is_active boolean)
language plpgsql security definer set search_path = '' as $$
declare
  v_nama text := btrim(p_nama);
  v_id bigint;
begin
  perform worker_intake_private.assert_admin();
  if v_nama is null or char_length(v_nama) = 0 then
    raise exception 'Nama kategori wajib diisi' using errcode = '22023';
  end if;
  if char_length(v_nama) > 100 then
    raise exception 'Nama kategori maksimal 100 karakter' using errcode = '22023';
  end if;
  insert into public.job_categories (nama) values (v_nama)
    returning public.job_categories.id into v_id;
  return query
    select c.id, c.nama, c.is_active
    from public.job_categories c where c.id = v_id;
exception when unique_violation then
  raise exception 'Kategori sudah ada' using errcode = '23505';
end;
$$;
revoke all on function public.admin_create_job_category(text) from public, anon;
grant execute on function public.admin_create_job_category(text) to authenticated;

create or replace function public.admin_rename_job_category(p_id bigint, p_nama text)
returns table(id bigint, nama text, is_active boolean, worker_count bigint)
language plpgsql security definer set search_path = '' as $$
declare
  v_old text;
  v_new text := btrim(p_nama);
begin
  perform worker_intake_private.assert_admin();
  if v_new is null or char_length(v_new) = 0 then
    raise exception 'Nama kategori wajib diisi' using errcode = '22023';
  end if;
  if char_length(v_new) > 100 then
    raise exception 'Nama kategori maksimal 100 karakter' using errcode = '22023';
  end if;
  select c.nama into v_old
    from public.job_categories c where c.id = p_id for update;
  if not found then
    raise exception 'Kategori tidak ditemukan' using errcode = 'P0002';
  end if;
  if v_old = v_new then
    return query
      select c.id, c.nama, c.is_active,
        (select count(*) from public.workers w where w.kategori = c.nama)
      from public.job_categories c where c.id = p_id;
    return;
  end if;
  if exists (select 1 from public.job_categories c
    where c.id <> p_id and lower(btrim(c.nama)) = lower(v_new)) then
    raise exception 'Kategori sudah ada' using errcode = '23505';
  end if;
  update public.job_categories c set nama = v_new where c.id = p_id;
  update public.workers w set kategori = v_new where w.kategori = v_old;
  return query
    select c.id, c.nama, c.is_active,
      (select count(*) from public.workers w where w.kategori = c.nama)
    from public.job_categories c where c.id = p_id;
end;
$$;
revoke all on function public.admin_rename_job_category(bigint, text) from public, anon;
grant execute on function public.admin_rename_job_category(bigint, text) to authenticated;

create or replace function public.admin_set_job_category_active(p_id bigint, p_active boolean)
returns table(id bigint, nama text, is_active boolean, worker_count bigint)
language plpgsql security definer set search_path = '' as $$
declare
  v_nama text;
  v_count bigint;
begin
  perform worker_intake_private.assert_admin();
  if p_active is null then
    raise exception 'Status wajib diisi' using errcode = '22023';
  end if;
  select c.nama into v_nama
    from public.job_categories c where c.id = p_id for update;
  if not found then
    raise exception 'Kategori tidak ditemukan' using errcode = 'P0002';
  end if;
  if p_active = false then
    select count(*) into v_count
      from public.workers w where w.kategori = v_nama;
    if v_count > 0 then
      raise exception 'Kategori masih dipakai % pekerja. Pindahkan dulu sebelum menonaktifkan.', v_count
        using errcode = '22023';
    end if;
  end if;
  update public.job_categories c set is_active = p_active where c.id = p_id;
  return query
    select c.id, c.nama, c.is_active,
      (select count(*) from public.workers w where w.kategori = c.nama)
    from public.job_categories c where c.id = p_id;
end;
$$;
revoke all on function public.admin_set_job_category_active(bigint, boolean) from public, anon;
grant execute on function public.admin_set_job_category_active(bigint, boolean) to authenticated;

notify pgrst, 'reload schema';
commit;
