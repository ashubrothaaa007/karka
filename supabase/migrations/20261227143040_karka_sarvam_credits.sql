-- Lifetime KARKA budget. Keep this schema out of the Data API's exposed schemas.
-- 1 credit = 1,000,000 micros. No per-user, per-product or calendar reset.
create schema karka_billing;
revoke all on schema karka_billing from public, anon, authenticated, service_role;
grant usage on schema karka_billing to service_role;

create table karka_billing.sarvam_budget (
  singleton boolean primary key check (singleton),
  reserved_micros bigint not null check (reserved_micros between 0 and 1000000000)
);
insert into karka_billing.sarvam_budget values (true, 0);

-- Opaque server IDs only. No identities, recordings, prompts or provider responses.
create table karka_billing.sarvam_reservations (
  request_id uuid primary key,
  product text not null check (product in (
    'chat','stt','tts','translate','document','prism','embeddings','dictate','agent','studio','cowork'
  )),
  micros bigint not null check (micros between 1 and 1000000000),
  reserved_at timestamptz not null default clock_timestamp()
);
alter table karka_billing.sarvam_budget enable row level security;
alter table karka_billing.sarvam_reservations enable row level security;
revoke all on karka_billing.sarvam_budget, karka_billing.sarvam_reservations
  from public, anon, authenticated, service_role;

-- Commit a conservative upper bound BEFORE dispatch. Never reuse a prior
-- approval, even on timeout. No refund, reset or balance-setting RPC.
create function karka_billing.reserve_credits(p_request uuid, p_product text, p_micros bigint)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  used bigint;
begin
  if p_request is null or p_product is null or p_micros is null
    or p_micros not between 1 and 1000000000
    or p_product not in (
      'chat','stt','tts','translate','document','prism','embeddings','dictate','agent','studio','cowork'
    )
  then return false; end if;

  -- Every worker locks this same row first. Never recreate a missing budget.
  select reserved_micros into used from karka_billing.sarvam_budget
    where singleton for update;
  if not found or p_micros > 1000000000 - used then return false; end if;

  insert into karka_billing.sarvam_reservations(request_id, product, micros)
    values (p_request, p_product, p_micros) on conflict (request_id) do nothing;
  if not found then return false; end if;
  update karka_billing.sarvam_budget set reserved_micros = used + p_micros where singleton;
  if not found then raise exception 'Budget update failed'; end if;
  return true;
end;
$$;
revoke all on function karka_billing.reserve_credits(uuid,text,bigint)
  from public, anon, authenticated, service_role;
grant execute on function karka_billing.reserve_credits(uuid,text,bigint) to service_role;

-- Only the service role may request an admission. Privileged table access
-- stays in the private schema. This wrapper has no elevated privileges.
create function public.karka_reserve_credits(p_request uuid, p_product text, p_micros bigint)
returns boolean language sql security invoker set search_path = ''
as $$
  select case when current_user = 'service_role'
    then karka_billing.reserve_credits(p_request, p_product, p_micros)
    else false end;
$$;
revoke all on function public.karka_reserve_credits(uuid,text,bigint)
  from public, anon, authenticated, service_role;
grant execute on function public.karka_reserve_credits(uuid,text,bigint) to service_role;
