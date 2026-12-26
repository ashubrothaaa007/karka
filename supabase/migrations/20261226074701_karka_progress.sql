-- One private, versioned save per signed-in player. No audio or API credentials.
create table public.karka_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  revision integer not null default 1 check (revision > 0),
  saved_at timestamptz not null default now(),
  snapshot jsonb not null check (
    jsonb_typeof(snapshot) = 'object'
    and snapshot ?& array['version', 'game']
    and snapshot -> 'version' = '1'::jsonb
    and jsonb_typeof(snapshot -> 'game') = 'object'
    and octet_length(snapshot::text) <= 1048576
  )
);

alter table public.karka_progress enable row level security;
revoke all on public.karka_progress from public, anon, authenticated;
grant select, insert on public.karka_progress to authenticated;
grant update (snapshot, revision, saved_at) on public.karka_progress to authenticated;

create policy "Read own save" on public.karka_progress
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Create own save" on public.karka_progress
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Update own save" on public.karka_progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
