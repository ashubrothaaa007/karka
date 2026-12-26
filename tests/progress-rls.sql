-- Run only in an empty disposable PostgreSQL instance, never a linked project.
\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable
  as $$ select current_setting('test.uid', true)::uuid $$;
grant usage on schema auth to authenticated;
insert into auth.users values
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000002');

\i supabase/migrations/20261226074701_karka_progress.sql

set local role authenticated;
set local test.uid = '00000000-0000-0000-0000-000000000001';
insert into public.karka_progress (user_id, snapshot)
  values (auth.uid(), '{"version":1,"game":{}}');
update public.karka_progress set revision = 2 where revision = 1;
do $$
begin
  if (select count(*) from public.karka_progress where revision = 2) <> 1 then
    raise exception 'Owner read/write failed';
  end if;
  if has_table_privilege('anon', 'public.karka_progress', 'SELECT,INSERT,UPDATE,DELETE') then
    raise exception 'Unexpected guest access';
  end if;
end $$;
set local test.uid = '00000000-0000-0000-0000-000000000002';
do $$
begin
  if exists(select from public.karka_progress) then
    raise exception 'Cross-user read';
  end if;
  update public.karka_progress set revision = 3;
  if found then raise exception 'Cross-user write'; end if;
  begin
    insert into public.karka_progress (user_id, snapshot)
    values ('00000000-0000-0000-0000-000000000001','{"version":1,"game":{}}');
    raise exception 'Spoofed owner accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.karka_progress (user_id, snapshot)
      values (auth.uid(), '{"version":1}');
    raise exception 'Malformed save accepted';
  exception when check_violation then null;
  end;
end $$;
rollback;
