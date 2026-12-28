-- Read-only availability for one standard spoken reply. A true response
-- never authorises a purchase. Each provider call still needs an atomic
-- reservation in karka_reserve_credits, even after a successful check.
create function karka_billing.lesson_ready()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from karka_billing.sarvam_budget
    where singleton
      -- Saaras 500,000 + 105B 1,400,000 + Bulbul 2,000,000 microcredits.
      and 1000000000 - reserved_micros >= 3900000
      and pg_catalog.has_function_privilege(
        'service_role',
        pg_catalog.to_regprocedure('public.karka_reserve_credits(uuid,text,bigint)')::oid,
        'EXECUTE'
      )
      and pg_catalog.has_function_privilege(
        'service_role',
        pg_catalog.to_regprocedure('karka_billing.reserve_credits(uuid,text,bigint)')::oid,
        'EXECUTE'
      )
  );
$$;
revoke all on function karka_billing.lesson_ready()
  from public, anon, authenticated, service_role;
grant execute on function karka_billing.lesson_ready() to service_role;

-- Only the server role may probe readiness. No balances or identifiers
-- leave the private schema. Missing functions resolve to NULL and fail closed.
create function public.karka_lesson_ready()
returns boolean language sql stable security invoker set search_path = ''
as $$
  select case when current_user = 'service_role'
    then karka_billing.lesson_ready()
    else false end;
$$;
revoke all on function public.karka_lesson_ready()
  from public, anon, authenticated, service_role;
grant execute on function public.karka_lesson_ready() to service_role;
