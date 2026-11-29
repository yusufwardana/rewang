-- LOCAL ISOLATED POSTGRES ONLY. Run as the migration owner with ON_ERROR_STOP=1.
-- Requires the new migration, auth.jwt() reading request.jwt.claims, roles
-- anon/authenticated, and empty minimal join tables with RLS and no policies.
-- No auth.users dependency. Every fixture and session change is rolled back.
-- The old RPC compatibility check runs too when that RPC has been installed.

begin;

-- Refuse an unexpected database fixture instead of clearing existing data.
do $$
begin
  if exists (select 1 from public.buyers)
    or exists (select 1 from public.workers)
    or exists (select 1 from public.unlocked_contacts)
    or exists (select 1 from public.buyer_reports) then
    raise exception 'claims-page-tests requires empty isolated join tables';
  end if;
end;
$$;

insert into public.buyers (id, nama, email, no_wa)
values ('00000000-0000-4000-8000-000000000001',
  'Buyer pagination fixture', 'claims-page-test@example.invalid', '08000000001');

insert into public.workers (id, nama, kategori, kecamatan)
select -900000 - n, 'Worker fixture ' || n, 'Tukang Bangunan', 'Laweyan'
from generate_series(1, 182) as fixture(n);

-- The minimal join-only schema may omit unlocked_contacts.buyer_id; include
-- it when present so the fixture also supports the original FK relationship.
do $$
begin
  if exists (
    select 1 from pg_catalog.pg_attribute
    where attrelid = 'public.unlocked_contacts'::regclass
      and attname = 'buyer_id' and not attisdropped
  ) then
    execute $fixture$
      insert into public.unlocked_contacts
        (id, buyer_id, worker_id, no_wa_terbuka, unlocked_at, garansi_sampai)
      select ('10000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
        '00000000-0000-4000-8000-000000000001'::uuid,
        -900000 - n, '08000000002',
        '1999-01-01 00:00:00+00'::timestamptz,
        '1999-01-02 00:00:00+00'::timestamptz
      from generate_series(1, 182) as fixture(n)
    $fixture$;
  else
    insert into public.unlocked_contacts
      (id, worker_id, no_wa_terbuka, unlocked_at, garansi_sampai)
    select ('10000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
      -900000 - n, '08000000002',
      '1999-01-01 00:00:00+00'::timestamptz,
      '1999-01-02 00:00:00+00'::timestamptz
    from generate_series(1, 182) as fixture(n);
  end if;
end;
$$;

-- 61 pending: one old request and 60 sharing a timestamp. All 121 history
-- rows are newer, span four timestamps, and mix approved/rejected statuses.
insert into public.buyer_reports
  (id, unlocked_id, buyer_id, alasan, bukti_chat, status,
    kredit_dikembalikan, resolved_at, created_at)
select ('20000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  ('10000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  '00000000-0000-4000-8000-000000000001'::uuid,
  'nomor_tidak_aktif', null,
  case when n <= 61 then 'pending'
    when n % 2 = 0 then 'approved' else 'rejected' end,
  n > 61 and n % 2 = 0,
  case when n > 61 then '2026-11-02 00:00:00+00'::timestamptz end,
  case when n = 1 then '2000-01-01 00:00:00+00'::timestamptz
    when n <= 61 then '2001-01-01 00:00:00+00'::timestamptz
    else '2026-11-01 00:00:00+00'::timestamptz
      + ((n - 62) / 40) * interval '1 hour' end
from generate_series(1, 182) as fixture(n);

-- PUBLIC and anon must have no execute access, even with an admin claim.
do $$
begin
  if pg_catalog.has_function_privilege('anon',
    'public.admin_list_buyer_reports_page(text,timestamp with time zone,uuid,integer)',
    'execute') then
    raise exception 'anon or inherited PUBLIC can execute the new RPC';
  end if;
  if not pg_catalog.has_function_privilege('authenticated',
    'public.admin_list_buyer_reports_page(text,timestamp with time zone,uuid,integer)',
    'execute') then
    raise exception 'authenticated lacks execute access';
  end if;
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"app_metadata":{"role":"admin"}}';

do $$
declare
  v_view text;
  v_seen uuid[];
  v_after_created_at timestamptz;
  v_after_id uuid;
  v_previous_created_at timestamptz;
  v_previous_id uuid;
  v_page_rows integer;
  v_pages integer;
  v_expected integer;
  v_row record;
  v_count integer;
  v_oldest uuid := '20000000-0000-4000-8000-000000000001';
begin
  -- Omitted arguments select pending with limit 26, not the newest 100 total.
  select count(*) into v_count from public.admin_list_buyer_reports_page();
  if v_count <> 26 then raise exception 'default page size: %', v_count; end if;
  if not exists (select 1 from public.admin_list_buyer_reports_page() p
    where p.id = v_oldest) then
    raise exception 'Old pending request is hidden by newer history';
  end if;
  if exists (select 1 from public.admin_list_buyer_reports_page() p
    where p.status <> 'pending') then
    raise exception 'Default view contains history';
  end if;

  select count(*) into v_count
    from public.admin_list_buyer_reports_page('pending', null, null, 1);
  if v_count <> 1 then raise exception 'limit 1: %', v_count; end if;
  select count(*) into v_count
    from public.admin_list_buyer_reports_page('history', null, null, 51);
  if v_count <> 51 then raise exception 'limit 51: %', v_count; end if;

  foreach v_view in array array['pending', 'history'] loop
    v_seen := array[]::uuid[];
    v_after_created_at := null;
    v_after_id := null;
    v_previous_created_at := null;
    v_previous_id := null;
    v_pages := 0;
    v_expected := case when v_view = 'pending' then 61 else 121 end;
    loop
      v_page_rows := 0;
      for v_row in
        select p.* from public.admin_list_buyer_reports_page(
          v_view, v_after_created_at, v_after_id, 26
        ) with ordinality p order by p.ordinality
      loop
        if v_row.id = any(v_seen) then
          raise exception 'Duplicate cursor row in %: %', v_view, v_row.id;
        end if;
        if (v_view = 'pending' and v_row.status <> 'pending')
          or (v_view = 'history' and v_row.status = 'pending') then
          raise exception 'Wrong status % in %', v_row.status, v_view;
        end if;
        if v_previous_id is not null then
          if (v_view = 'pending' and (v_row.created_at, v_row.id)
              <= (v_previous_created_at, v_previous_id))
            or (v_view = 'history' and (v_row.created_at, v_row.id)
              >= (v_previous_created_at, v_previous_id)) then
            raise exception 'Wrong timestamp/id order in %', v_view;
          end if;
        end if;
        if v_row.buyer_nama is distinct from 'Buyer pagination fixture'
          or v_row.buyer_email is distinct from 'claims-page-test@example.invalid'
          or v_row.worker_kategori is distinct from 'Tukang Bangunan'
          or v_row.worker_kecamatan is distinct from 'Laweyan'
          or v_row.no_wa_terbuka is distinct from '08000000002' then
          raise exception 'Joined private data missing or incorrect';
        end if;
        v_seen := array_append(v_seen, v_row.id);
        v_previous_created_at := v_row.created_at;
        v_previous_id := v_row.id;
        v_after_created_at := v_row.created_at;
        v_after_id := v_row.id;
        v_page_rows := v_page_rows + 1;
      end loop;
      exit when v_page_rows = 0;
      if v_page_rows > 26 then raise exception 'Page limit exceeded'; end if;
      v_pages := v_pages + 1;
      if v_pages > 10 then raise exception 'Cursor failed to terminate'; end if;
    end loop;
    if cardinality(v_seen) <> v_expected then
      raise exception '% lost rows: expected %, got %',
        v_view, v_expected, cardinality(v_seen);
    end if;
    raise notice 'PASS %: % unique rows, % nonempty pages, terminal page empty',
      v_view, cardinality(v_seen), v_pages;
  end loop;
end;
$$;

-- Each invalid argument must raise 22023, rather than silently returning all
-- rows, an empty page, or an uncapped limit. A missing failure raises P0001.
do $$
declare
  v_sql text;
  v_tests integer := 0;
begin
  foreach v_sql in array array[
    $test$select * from public.admin_list_buyer_reports_page(p_view => null)$test$,
    $test$select * from public.admin_list_buyer_reports_page(p_view => 'invalid')$test$,
    $test$select * from public.admin_list_buyer_reports_page(p_view => '')$test$,
    $test$select * from public.admin_list_buyer_reports_page(p_after_created_at => now())$test$,
    $test$select * from public.admin_list_buyer_reports_page(p_after_id => '20000000-0000-4000-8000-000000000001')$test$,
    $test$select * from public.admin_list_buyer_reports_page(p_limit => null)$test$,
    $test$select * from public.admin_list_buyer_reports_page(p_limit => -1)$test$,
    $test$select * from public.admin_list_buyer_reports_page(p_limit => 0)$test$,
    $test$select * from public.admin_list_buyer_reports_page(p_limit => 52)$test$
  ] loop
    begin
      execute v_sql;
      raise exception 'Expected SQLSTATE 22023 for %', v_sql;
    exception when invalid_parameter_value then
      v_tests := v_tests + 1;
    end;
  end loop;
  raise notice 'PASS invalid arguments: % rejected with 22023', v_tests;
end;
$$;

-- The database role remains authenticated; only trusted app_metadata admin
-- may pass. Editable user_metadata and top-level role claims do not authorize.
do $$
declare
  v_claims text;
  v_tests integer := 0;
begin
  foreach v_claims in array array[
    '{}',
    '{"app_metadata":{"role":"buyer"}}',
    '{"app_metadata":{"role":"worker"}}',
    '{"app_metadata":{"role":""}}',
    '{"app_metadata":null}',
    '{"user_metadata":{"role":"admin"}}',
    '{"role":"admin"}',
    '{"app_metadata":{"role":"buyer"},"user_metadata":{"role":"admin"}}'
  ] loop
    perform pg_catalog.set_config('request.jwt.claims', v_claims, true);
    begin
      perform 1 from public.admin_list_buyer_reports_page();
      raise exception 'Non-admin claims accepted: %', v_claims;
    exception when insufficient_privilege then
      v_tests := v_tests + 1;
    end;
  end loop;
  raise notice 'PASS non-admin access: % claims rejected with 42501', v_tests;
end;
$$;

reset role;
set local role anon;
set local request.jwt.claims = '{"app_metadata":{"role":"admin"}}';
do $$
begin
  begin
    perform 1 from public.admin_list_buyer_reports_page();
    raise exception 'anon executed the RPC despite revoked privileges';
  exception when insufficient_privilege then
    raise notice 'PASS anon: execution denied with 42501 even with admin claim';
  end;
end;
$$;

reset role;
set local request.jwt.claims = '{"app_metadata":{"role":"admin"}}';
do $$
declare
  v_old regprocedure := to_regprocedure('public.admin_list_buyer_reports()');
  v_new regprocedure := 'public.admin_list_buyer_reports_page(text,timestamp with time zone,uuid,integer)'::regprocedure;
  v_count integer;
begin
  if v_old is null then
    raise notice 'SKIP old RPC compatibility: old migration is not installed';
  else
    if pg_catalog.pg_get_function_result(v_old)
      <> pg_catalog.pg_get_function_result(v_new) then
      raise exception 'Old/new RPC return contracts differ';
    end if;
    execute 'select count(*) from public.admin_list_buyer_reports()' into v_count;
    if v_count <> 100 then raise exception 'Old RPC limit changed: %', v_count; end if;
    raise notice 'PASS old RPC: identical result contract and original 100-row cap';
  end if;
end;
$$;

rollback;
