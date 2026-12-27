-- One bounded row per account. Never store audio, prompts, replies or profile data.
create schema karka_private;
revoke all on schema karka_private from public, anon, authenticated, service_role;

create table karka_private.kili_daily_usage (
  user_id uuid primary key references auth.users(id) on delete cascade,
  day_ist date not null,
  used smallint not null default 0 check (used between 0 and 3),
  turns jsonb not null default '{}'::jsonb check (jsonb_typeof(turns) = 'object')
);
alter table karka_private.kili_daily_usage enable row level security;
revoke all on karka_private.kili_daily_usage from public, anon, authenticated, service_role;

-- Return remaining starts, -1 if exhausted, or -2 for an invalid/ended session.
-- Only PostgREST's verified caller determines the account. No caller-supplied
-- user, clock, remaining balance or refund operation is accepted.
create function public.karka_kili_session(
  p_action text, p_session text, p_course text, p_mode text
) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  account uuid := auth.uid();
  usage_row karka_private.kili_daily_usage%rowtype;
  checked_at timestamptz;
  today date;
  session_id text;
  entry jsonb;
begin
  if account is null or coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'false' then
    raise insufficient_privilege using message = 'Sign in to use Kili voice';
  end if;
  if p_action is null or p_session is null or p_course is null or p_mode is null then
    return -2;
  end if;
  if p_action = 'status' then
    if p_session <> '' or p_course <> '' or p_mode <> '' then return -2; end if;
    return coalesce((
      select 3 - used from karka_private.kili_daily_usage
      where user_id = account and day_ist = (clock_timestamp() at time zone 'Asia/Kolkata')::date
    ), 3);
  end if;
  if p_action not in ('turn', 'end', 'call')
    or p_course not in ('ta','ml','hi','te','kn','bn','mr','gu','pa','od')
    or p_mode not in ('free','daily','shopping','travel','restaurant','interview','revision','day')
    or p_session !~* '^[0-9]{4}-[0-9]{2}-[0-9]{2}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
  then return -2; end if;

  -- Concurrent first requests converge on the same unique row. Read the
  -- wall clock after locking, including when a lock wait spans midnight.
  insert into karka_private.kili_daily_usage(user_id, day_ist)
    values (account, (clock_timestamp() at time zone 'Asia/Kolkata')::date)
    on conflict (user_id) do nothing;
  select * into strict usage_row from karka_private.kili_daily_usage
    where user_id = account for update;
  checked_at := clock_timestamp();
  today := (checked_at at time zone 'Asia/Kolkata')::date;
  if usage_row.day_ist <> today then
    usage_row.used := 0;
    usage_row.turns := '{}'::jsonb;
  end if;

  -- The prefix prevents a stale conversation silently spending tomorrow's quota.
  if left(p_session, 10) <> to_char(today, 'YYYY-MM-DD') then return -2; end if;
  session_id := lower(substr(p_session, 12));
  entry := usage_row.turns -> session_id;
  if entry is not null then
    -- A live ID can only admit the first signer, even across gateway workers.
    if p_action = 'call' or entry ->> 'course' is distinct from p_course
      or entry ->> 'mode' is distinct from p_mode
      or (entry ->> 'expires')::numeric <= extract(epoch from checked_at)
    then return -2; end if;
    if p_action = 'end' then
      update karka_private.kili_daily_usage
        set turns = jsonb_set(turns, array[session_id], 'null'::jsonb)
        where user_id = account;
    end if;
    return 3 - usage_row.used;
  end if;
  if p_action = 'end' then return -2; end if;

  if usage_row.used >= 3 then return -1; end if;
  if p_action = 'turn' then
    entry := jsonb_build_object('course', p_course, 'mode', p_mode,
      'expires', extract(epoch from checked_at + interval '30 minutes'));
  else
    -- Calls and ended topics share a non-reusable marker, never a signed URL.
    entry := 'null'::jsonb;
  end if;
  update karka_private.kili_daily_usage
    set day_ist = today, used = usage_row.used + 1,
        turns = jsonb_set(usage_row.turns, array[session_id], entry)
    where user_id = account;
  return 2 - usage_row.used;
end;
$$;
revoke all on function public.karka_kili_session(text,text,text,text) from public, anon, authenticated, service_role;
grant execute on function public.karka_kili_session(text,text,text,text) to authenticated;
