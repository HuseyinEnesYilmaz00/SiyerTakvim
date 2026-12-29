create table if not exists public.journeys (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  profile jsonb not null check (jsonb_typeof(profile) = 'object'),
  days jsonb not null check (jsonb_typeof(days) = 'array'),
  revision integer not null default 1 check (revision > 0)
);

alter table public.journeys enable row level security;
revoke all on public.journeys from anon, authenticated;
grant select, insert, update on public.journeys to authenticated;

drop policy if exists "Read own journey" on public.journeys;
create policy "Read own journey" on public.journeys
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own journey" on public.journeys;
create policy "Insert own journey" on public.journeys
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Update own journey" on public.journeys;
create policy "Update own journey" on public.journeys
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
