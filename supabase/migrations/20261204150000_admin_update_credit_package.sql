-- Pengaturan harga paket kredit dari dashboard admin.
-- App.tsx memuat paket dari public.credit_packages dan create_pending_purchase
-- membaca harga/jumlah kredit dari tabel yang sama saat checkout, jadi
-- perubahan di sini langsung berlaku untuk pembelian baru.
create or replace function public.admin_update_credit_package(
  p_id text, p_harga integer, p_jumlah_kredit integer,
  p_nama_paket text, p_label text
)
returns table(
  id text, nama_paket text, jumlah_kredit integer, harga integer,
  harga_per_kontak integer, label text, is_active boolean
)
language plpgsql security definer set search_path = '' as $$
declare
  v_nama text := btrim(p_nama_paket);
  v_label text := nullif(btrim(coalesce(p_label, '')), '');
  v_per_kontak integer;
begin
  perform worker_intake_private.assert_admin();
  if p_id is null or btrim(p_id) = '' then
    raise exception 'Paket tidak ditemukan' using errcode = 'P0002';
  end if;
  if p_harga is null or p_harga <= 0 then
    raise exception 'Harga harus lebih dari 0' using errcode = '22023';
  end if;
  if p_jumlah_kredit is null or p_jumlah_kredit <= 0 then
    raise exception 'Jumlah kredit harus lebih dari 0' using errcode = '22023';
  end if;
  if v_nama is null or char_length(v_nama) = 0 then
    raise exception 'Nama paket wajib diisi' using errcode = '22023';
  end if;
  if char_length(v_nama) > 100 then
    raise exception 'Nama paket maksimal 100 karakter' using errcode = '22023';
  end if;
  if v_label is not null and char_length(v_label) > 100 then
    raise exception 'Label maksimal 100 karakter' using errcode = '22023';
  end if;
  v_per_kontak := greatest(1, round(p_harga::numeric / p_jumlah_kredit)::integer);
  update public.credit_packages p
    set nama_paket = v_nama,
        jumlah_kredit = p_jumlah_kredit,
        harga = p_harga,
        harga_per_kontak = v_per_kontak,
        label = v_label
    where p.id = p_id;
  if not found then
    raise exception 'Paket tidak ditemukan' using errcode = 'P0002';
  end if;
  return query
    select p.id, p.nama_paket, p.jumlah_kredit, p.harga,
           p.harga_per_kontak, p.label, p.is_active
      from public.credit_packages p where p.id = p_id;
end;
$$;

revoke all on function public.admin_update_credit_package(text, integer, integer, text, text) from public, anon;
grant execute on function public.admin_update_credit_package(text, integer, integer, text, text) to authenticated;
