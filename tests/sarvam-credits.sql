-- Only for an empty disposable PostgreSQL cluster. Run via scripts/test-sarvam-credits.mjs.
\set ON_ERROR_STOP on
begin;
create role anon;
create role authenticated;
create role service_role bypassrls;
-- Simulate permissive project defaults, including the elevated backend role.
alter default privileges grant execute on functions to anon, authenticated, service_role;
alter default privileges grant all on tables to anon, authenticated, service_role;

\i supabase/migrations/20261227143040_karka_sarvam_credits.sql

do $$
declare
  actor text;
  relation regclass;
begin
  foreach actor in array array['anon','authenticated','service_role'] loop
    if has_function_privilege(actor,'public.karka_reserve_credits(uuid,text,bigint)','execute')
         is distinct from (actor = 'service_role')
      or has_function_privilege(actor,'karka_billing.reserve_credits(uuid,text,bigint)','execute')
         is distinct from (actor = 'service_role')
      or has_schema_privilege(actor,'karka_billing','create')
    then raise exception 'Unexpected API privilege for %', actor; end if;
    foreach relation in array array['karka_billing.sarvam_budget'::regclass,
        'karka_billing.sarvam_reservations'::regclass] loop
      if has_table_privilege(actor,relation,'select,insert,update,delete,truncate,references,trigger')
        or not (select relrowsecurity from pg_class where oid = relation)
      then raise exception 'Unexpected table access for % on %', actor, relation; end if;
    end loop;
  end loop;
end;
$$;

set local role service_role;
do $$
begin
  begin
    update karka_billing.sarvam_budget set reserved_micros = 0;
    raise exception 'Service role can reset the cap';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from karka_billing.sarvam_reservations;
    raise exception 'Service role can erase replay protection';
  exception when insufficient_privilege then null;
  end;
end;
$$;

create function pg_temp.check_credit(expected boolean, request_id uuid, product text, micros bigint)
returns void language plpgsql as $$
begin
  if public.karka_reserve_credits(request_id, product, micros) is distinct from expected
    then raise exception 'Unexpected admission for % at %', product, micros; end if;
end;
$$;
select pg_temp.check_credit(false, null, 'agent', 1);
select pg_temp.check_credit(false, gen_random_uuid(), null, 1);
select pg_temp.check_credit(false, gen_random_uuid(), 'chat', null);
select pg_temp.check_credit(false, gen_random_uuid(), 'CHAT', 1);
select pg_temp.check_credit(false, gen_random_uuid(), repeat('x', 10000), 1);
select pg_temp.check_credit(false, gen_random_uuid(), 'refund', 1);
select pg_temp.check_credit(false, gen_random_uuid(), 'stt', 0);
select pg_temp.check_credit(false, gen_random_uuid(), 'tts', -1);
select pg_temp.check_credit(false, gen_random_uuid(), 'translate', 1000000001);
select pg_temp.check_credit(false, gen_random_uuid(), 'document', 9223372036854775807);

savepoint before_reservation;
select pg_temp.check_credit(true, '00000000-0000-0000-0000-000000000001', 'chat', 1000000000);
select pg_temp.check_credit(false, gen_random_uuid(), 'agent', 1);
rollback to before_reservation;
-- A transaction rollback removes the uncommitted ID and debit together.
select pg_temp.check_credit(true, '00000000-0000-0000-0000-000000000001', 'chat', 1);
select pg_temp.check_credit(false, '00000000-0000-0000-0000-000000000001', 'chat', 1);
select pg_temp.check_credit(false, '00000000-0000-0000-0000-000000000001', 'agent', 20);
select pg_temp.check_credit(true, gen_random_uuid(), product, 1)
  from unnest(array['stt','tts','translate','document','prism','embeddings','dictate','agent','studio','cowork']) product;
select pg_temp.check_credit(false, gen_random_uuid(), 'agent', 999999990);
select pg_temp.check_credit(true, gen_random_uuid(), 'studio', 999999989);
select pg_temp.check_credit(false, gen_random_uuid(), 'chat', 1);
reset role;
do $$
begin
  if (select count(*) from karka_billing.sarvam_reservations) <> 12
    or (select sum(micros) from karka_billing.sarvam_reservations) <> 1000000000
    or (select reserved_micros from karka_billing.sarvam_budget) <> 1000000000
  then raise exception 'Budget and reservations diverged'; end if;
end;
$$;

-- Missing singleton must never reinitialize the allowance on demand.
delete from karka_billing.sarvam_budget;
set local role service_role;
select pg_temp.check_credit(false, gen_random_uuid(), 'prism', 1);
rollback;
