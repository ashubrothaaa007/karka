-- Run with psql from the project root against EMPTY disposable PostgreSQL only.
-- This creates local test roles and stub Auth functions. It never needs a JWT.
\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable
  as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable
  as $$ select jsonb_build_object('is_anonymous', current_setting('test.guest', true) = 'yes') $$;
insert into auth.users values
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000002');

\i supabase/migrations/20261227113423_karka_kili_session.sql

do $$
begin
  if has_function_privilege('anon', 'public.karka_kili_session(text,text,text,text)', 'execute')
    or has_table_privilege('authenticated', 'karka_private.kili_daily_usage', 'select,insert,update,delete')
    or not (select relrowsecurity from pg_class where oid = 'karka_private.kili_daily_usage'::regclass)
  then raise exception 'Quota storage or API permissions'; end if;
end;
$$;

create function pg_temp.check_quota(expected integer, action text,
  session_id text default '', course text default '', mode_id text default '')
returns void language plpgsql as $$
declare actual integer;
begin
  actual := public.karka_kili_session(action, session_id, course, mode_id);
  if actual is distinct from expected then
    raise exception '% expected % but got %', action, expected, actual;
  end if;
end;
$$;
set local role authenticated;
do $$
begin
  begin
    perform public.karka_kili_session('status', '', '', '');
    raise exception 'Missing identity allowed';
  exception when insufficient_privilege then null;
  end;
  perform set_config('test.uid','00000000-0000-0000-0000-000000000001',true);
  perform set_config('test.guest','yes',true);
  begin
    perform public.karka_kili_session('call', '', 'ta', 'day');
    raise exception 'Anonymous account allowed';
  exception when insufficient_privilege then null;
  end;
end;
$$;
set local test.guest = 'no';
set local time zone 'Pacific/Honolulu';
select to_char(clock_timestamp() at time zone 'Asia/Kolkata','YYYY-MM-DD') || '/' as prefix \gset
\set first :prefix '00000000-0000-0000-0000-0000000000af'
\set second :prefix '00000000-0000-0000-0000-0000000000bf'
\set third :prefix '00000000-0000-0000-0000-0000000000cf'
\set fourth :prefix '00000000-0000-0000-0000-0000000000df'

select pg_temp.check_quota(3, 'status');
select pg_temp.check_quota(-2, 'turn', 'invalid', 'ml', 'free');
select pg_temp.check_quota(-2, 'turn', '1970-01-01/00000000-0000-0000-0000-0000000000af', 'ml', 'free');
select pg_temp.check_quota(-2, 'turn', :'first', 'invalid', 'free');
select pg_temp.check_quota(-2, 'turn', :'first', 'ml', 'invalid');
select pg_temp.check_quota(-2, 'end', :'first', 'ml', 'free');
select pg_temp.check_quota(-2, 'call', '', 'ml', 'free');
select pg_temp.check_quota(-2, 'call', '1970-01-01/00000000-0000-0000-0000-0000000000af', 'ml', 'free');
select pg_temp.check_quota(3, 'status');
select pg_temp.check_quota(2, 'turn', :'first', 'ml', 'free');
select pg_temp.check_quota(2, 'turn', upper(:'first'), 'ml', 'free');
select pg_temp.check_quota(-2, 'turn', :'first', 'ml', 'day');
select pg_temp.check_quota(-2, 'turn', :'first', 'ta', 'free');
select pg_temp.check_quota(2, 'end', :'first', 'ml', 'free');
select pg_temp.check_quota(-2, 'turn', :'first', 'ml', 'free');
select pg_temp.check_quota(-2, 'call', :'first', 'ml', 'free');
select pg_temp.check_quota(1, 'call', :'fourth', 'ta', 'interview');
select pg_temp.check_quota(-2, 'call', upper(:'fourth'), 'ta', 'interview');
select pg_temp.check_quota(-2, 'turn', :'fourth', 'ta', 'interview');
select pg_temp.check_quota(1, 'status');
select pg_temp.check_quota(0, 'turn', :'second', 'hi', 'shopping');
select pg_temp.check_quota(-1, 'call', :'third', 'ta', 'interview');
select pg_temp.check_quota(-1, 'turn', :'third', 'ta', 'day');
select pg_temp.check_quota(0, 'turn', :'second', 'hi', 'shopping');
select pg_temp.check_quota(0, 'status');

set local test.uid = '00000000-0000-0000-0000-000000000002';
select pg_temp.check_quota(3, 'status');
select pg_temp.check_quota(2, 'call', :'second', 'od', 'travel');
select pg_temp.check_quota(1, 'call', :'third', 'od', 'travel');
select pg_temp.check_quota(0, 'turn', :'first', 'od', 'travel');
select pg_temp.check_quota(-1, 'call', :'fourth', 'od', 'travel');

-- Simulate expiry and day rollover as the table owner, never via the RPC.
reset role;
update karka_private.kili_daily_usage
  set turns = jsonb_set(turns, '{00000000-0000-0000-0000-0000000000af,expires}', '0')
  where user_id = '00000000-0000-0000-0000-000000000002';
update karka_private.kili_daily_usage
  set day_ist = day_ist - 1 where user_id = '00000000-0000-0000-0000-000000000001';
set local role authenticated;
select pg_temp.check_quota(-2, 'turn', :'first', 'od', 'travel');
select pg_temp.check_quota(0, 'status');
set local test.uid = '00000000-0000-0000-0000-000000000001';
select pg_temp.check_quota(3, 'status');
select pg_temp.check_quota(2, 'turn', :'first', 'ml', 'free');
select pg_temp.check_quota(2, 'status');
rollback;
